import type { Message } from "ai";
import type { Dispatch, SetStateAction } from "react";
import type { TLShapeId } from "tldraw";

import { useStore } from "@nanostores/react";
import { useChat } from "ai/react";
import { useAnimate } from "framer-motion";
import { memo, useEffect, useRef, useState } from "react";
import { cssTransition, toast, ToastContainer } from "react-toastify";

import { LoadingSpinner } from "~/components/ui/LoadingSpinner";
import { useMessageParser, usePromptEnhancer, useShortcuts, useSnapScroll } from "~/lib/hooks";
import { useChatHistory } from "~/lib/persistence";
import { chatStore } from "~/lib/stores/chat";
import { selectedElementStore, selectionModeStore } from "~/lib/stores/selection";
import { workbenchStore } from "~/lib/stores/workbench";
import { updateChatHistory } from "~/lib/supabase/projectService";
import { fileModificationsToHTML } from "~/utils/diff";
import { cubicEasingFn } from "~/utils/easings";
import { logBanner } from "~/utils/general";
import { createScopedLogger } from "~/utils/logger";
import { createSampler } from "~/utils/sampler";
import type { GitHubRepo } from '~/lib/github/types';

import { BaseChat } from "./BaseChat";

type Attachment = {
  name: string;
  contentType: string;
  url: string;
};

const toastAnimation = cssTransition({
  enter: "animated fadeInRight",
  exit: "animated fadeOutRight",
});

const logger = createScopedLogger("Chat");

logBanner();

type ChatImplProps = {
  initialMessages: Message[];
  storeMessageHistory: (messages: Message[]) => Promise<void>;
  showWorkbench: boolean;
  setShowWorkbench: Dispatch<SetStateAction<boolean>>;
};

const processSampledMessages = createSampler(
  (options: {
    messages: Message[];
    initialMessages: Message[];
    isLoading: boolean;
    parseMessages: (messages: Message[], isLoading: boolean) => void;
    storeMessageHistory: (messages: Message[]) => Promise<void>;
  }) => {
    const { messages, initialMessages, isLoading, parseMessages, storeMessageHistory } = options;

    parseMessages(messages, isLoading);

    if (messages.length > initialMessages.length) {
      storeMessageHistory(messages).catch(error => toast.error(error.message));
    }
  },
  50,
);

export const ChatImpl = memo(
  ({ initialMessages, storeMessageHistory, showWorkbench, setShowWorkbench }: ChatImplProps) => {
    useShortcuts();

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [chatStarted, setChatStarted] = useState(initialMessages.length > 0);
    const { showChat } = useStore(chatStore);
    const [animationScope, animate] = useAnimate();
    const [, setVariantName] = useState<string | null>(null);
    const [pendingCompletions, setPendingCompletions] = useState<Set<string>>(new Set());
    const actionAlert = useStore(workbenchStore.alert);
    const currentFigmaDataRef = useRef<{ code: string; image: string } | null>(null);
    const currentAttachmentsRef = useRef<Attachment[]>([]);
    // Add currentGithubRepoRef for onGithubRepoSelect
    const currentGithubRepoRef = useRef<GitHubRepo | null>(null);

    const { messages, isLoading, input, handleInputChange, setInput, stop, append: _append, handleSubmit } = useChat({
      api: "/api/chat",
      experimental_prepareRequestBody: (options) => {
        const selectionType = selectionModeStore.selectionType.get();
        const selectedElement = selectedElementStore.element.get();

        // Get file data from workbench store for tools
        const fileData = workbenchStore.files.get();

        if (currentFigmaDataRef.current) {
          const requestBody = {
            messages: options.messages,
            contextData: currentFigmaDataRef.current.code,
            promptType: "figma",
            fileData,
            experimental_attachments: currentAttachmentsRef.current,
          } as any;
          return requestBody;
        }

        const requestBody = {
          messages: options.messages,
          promptType: selectionType || "general",
          contextData: selectedElement,
          fileData,
          experimental_attachments: currentAttachmentsRef.current,
        } as any;
        return requestBody;
      },
      onError: (error) => {
        logger.error("Request failed\n\n", error);
        toast.error("There was an error processing your request");
      },
      onFinish: async (response) => {
        logger.debug("Finished streaming");

        // Create a unique completion ID for this response
        const completionId = `completion-${Date.now()}-${Math.random()}`;

        // Add to pending completions
        setPendingCompletions(prev => new Set([...prev, completionId]));

        // Register callback for when all actions are complete
        const messageId = response.id || `msg-${Date.now()}`;
        workbenchStore.onArtifactComplete(messageId, () => {
          logger.debug("All actions complete for message:", messageId);
          setPendingCompletions(prev => {
            const newSet = new Set(prev);
            newSet.delete(completionId);
            return newSet;
          });
          // Mark message as complete to release post-artifact content
          markMessageComplete(messageId);
        });

        // append(response);
        await updateChatHistory(response);
      },
      initialMessages,
    });

    const { resetEnhancer } = usePromptEnhancer();
    const { parsedMessages, parseMessages, markMessageComplete, completedMessages } = useMessageParser();

    const TEXTAREA_MAX_HEIGHT = chatStarted ? 400 : 200;

    useEffect(() => {
      chatStore.setKey("started", initialMessages.length > 0);
    }, []);

    useEffect(() => {
      processSampledMessages({
        messages,
        initialMessages,
        isLoading,
        parseMessages,
        storeMessageHistory,
      });
    }, [messages, isLoading, parseMessages]);

    // Re-parse messages when completion status changes
    useEffect(() => {
      if (messages.length > 0) {
        parseMessages(messages, isLoading);
      }
    }, [completedMessages, messages, isLoading, parseMessages]);

    const abort = () => {
      stop();
      chatStore.setKey("aborted", true);
      workbenchStore.abortAllActions();
    };

    useEffect(() => {
      const textarea = textareaRef.current;

      if (textarea) {
        textarea.style.height = "auto";

        const scrollHeight = textarea.scrollHeight;

        textarea.style.height = `${Math.min(scrollHeight, TEXTAREA_MAX_HEIGHT)}px`;
        textarea.style.overflowY = scrollHeight > TEXTAREA_MAX_HEIGHT ? "auto" : "hidden";
      }
    }, [input, textareaRef]);

    const runAnimation = async () => {
      if (chatStarted) {
        return;
      }

      await Promise.all([
        animate("#examples", { opacity: 0, display: "none" }, { duration: 0.1 }),
        animate("#intro", { opacity: 0, flex: 1 }, { duration: 0.2, ease: cubicEasingFn }),
      ]);

      chatStore.setKey("started", true);

      setChatStarted(true);
    };

    // Track messages with hidden attachments only in demo mode
    // const [hiddenAttachmentsMap, setHiddenAttachmentsMap] = useState<Record<string, Attachment[]>>({});
    // const [messageCounter, setMessageCounter] = useState(0);

    const sendMessage = async (
      _event: React.UIEvent,
      messageInput?: {
        content: string;
        figmaData?: { code: string; image: string } | null;
        experimental_attachments?: Attachment[];
      },
    ) => {
      const _input = messageInput?.content || input;

      if (_input.length === 0 || isLoading) {
        return;
      }

      /**
       * @note (delm) Usually saving files shouldn't take long but it may take longer if there
       * many unsaved files. In that case we need to block user input and show an indicator
       * of some kind so the user is aware that something is happening. But I consider the
       * happy case to be no unsaved files and I would expect users to save their changes
       * before they send another message.
       */
      await workbenchStore.saveAllFiles();

      const fileModifications = workbenchStore.getFileModifcations();

      chatStore.setKey("aborted", false);

      runAnimation();

      const attachments: Attachment[] = messageInput?.experimental_attachments || [];

      if (messageInput?.figmaData?.image) {
        attachments.push({
          name: "figma-design.png",
          contentType: "image/png",
          url: messageInput.figmaData.image,
        });
      }

      // Store attachments in ref for experimental_prepareRequestBody to access
      currentAttachmentsRef.current = attachments;

      // Handle file modifications
      let finalInput = _input;
      if (fileModifications !== undefined) {
        const diff = fileModificationsToHTML(fileModifications);
        finalInput = `${diff}\n\n${_input}`;

        /**
         * After sending a new message we reset all modifications since the model
         * should now be aware of all the changes.
         */
        workbenchStore.resetAllFileModifications();
      }

      // Set the input content first
      setInput(finalInput);

      // Use handleSubmit with experimental_attachments
      const submitEvent = new Event("submit") as any;
      submitEvent.preventDefault = () => {};

      handleSubmit(submitEvent, {
        experimental_attachments: attachments,
      });

      setInput("");
      currentFigmaDataRef.current = null;
      resetEnhancer();
      textareaRef.current?.blur();
    };

    const [messageRef, scrollRef] = useSnapScroll();

    useEffect(() => {
      const handleCustomSendMessage = () => {
        sendMessage({} as React.UIEvent);
      };

      if (typeof window !== "undefined") {
        window.chatSendMessage = (content: string) => {
          const userMessage = {
            id: `user-${Date.now()}`,
            role: "user" as const,
            content,
          };

          _append(userMessage);
        };
      }

      document.addEventListener("chat:send-message", handleCustomSendMessage);

      return () => {
        document.removeEventListener("chat:send-message", handleCustomSendMessage);
      };
    }, [sendMessage, _append]);

    useEffect(() => {
      const handleSetVariant = (event: CustomEvent) => {
        const { variantName } = event.detail;
        setVariantName(variantName);
      };

      document.addEventListener("chat:set-variant", handleSetVariant as EventListener);

      return () => {
        document.removeEventListener("chat:set-variant", handleSetVariant as EventListener);
      };
    }, [setVariantName]);

    // initialize workbench with error handler
    useEffect(() => {
      if (workbenchStore) {
        workbenchStore.addErrorHandler((error) => {
          toast.error(error, {
            position: "top-right",
            autoClose: false,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          });
        });
      }
    }, []);

    const selectedNodeIds = useStore(workbenchStore.selectedNodeId);

    return (
      <BaseChat
        ref={animationScope}
        textareaRef={textareaRef}
        input={input}
        showChat={showChat}
        chatStarted={chatStarted}
        isStreaming={isLoading}
        hasOperationsPending={pendingCompletions.size > 0}
        sendMessage={sendMessage}
        messageRef={messageRef}
        scrollRef={scrollRef}
        handleInputChange={handleInputChange}
        handleStop={abort}
        messages={messages.map((message, i) => {
          if (message.role === "user") {
            return message;
          }

          return {
            ...message,
            content: parsedMessages[i] || "",
          };
        })}
        showWorkbench={showWorkbench}
        setShowWorkbench={setShowWorkbench}
        actionAlert={actionAlert}
        clearAlert={() => workbenchStore.clearAlert()}
        onFigmaDataChange={(data) => {
          currentFigmaDataRef.current = data;
        }}
        onGithubRepoSelect={(repo) => {
          currentGithubRepoRef.current = repo;
        }}
        selectedNodeId={Array.isArray(selectedNodeIds) ? (selectedNodeIds as TLShapeId[]) : ([selectedNodeIds].filter(Boolean) as TLShapeId[])}
        setSelectedNodeId={(nodeIds) => workbenchStore.setSelectedNodeId(nodeIds)}
        nodes={Array.isArray(selectedNodeIds) ? (selectedNodeIds as TLShapeId[]) : ([selectedNodeIds].filter(Boolean) as TLShapeId[])}
        // {...(isDemoMode() ? { hiddenAttachmentsMap } : {})}
      />
    );
  },
);

type ChatProps = {
  showWorkbench: boolean;
  setShowWorkbench: Dispatch<SetStateAction<boolean>>;
};

export function Chat({ showWorkbench, setShowWorkbench }: ChatProps) {
  const { ready, initialMessages, storeMessageHistory } = useChatHistory();

  return (
    <>
      {ready
        ? (
            <ChatImpl
              initialMessages={initialMessages}
              storeMessageHistory={storeMessageHistory}
              showWorkbench={showWorkbench}
              setShowWorkbench={setShowWorkbench}
            />
          )
        : (
            <LoadingSpinner />
          )}
      <ToastContainer
        closeButton={({ closeToast }) => {
          return (
            <button className="Toastify__close-button" onClick={closeToast}>
              <div className="i-ph:x text-lg" />
            </button>
          );
        }}
        icon={({ type }) => {
          /**
           * @todo Handle more types if we need them. This may require extra color palettes.
           */
          switch (type) {
            case "success": {
              return <div className="i-ph:check-bold text-fiddle-elements-icon-success text-2xl" />;
            }
            case "error": {
              return <div className="i-ph:warning-circle-bold text-fiddle-elements-icon-error text-2xl" />;
            }
          }

          return undefined;
        }}
        position="bottom-right"
        pauseOnFocusLoss
        transition={toastAnimation}
      />
    </>
  );
}

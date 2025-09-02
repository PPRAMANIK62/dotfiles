import type { Message } from "ai";
import type { Dispatch, RefCallback, SetStateAction } from "react";
import type { TLShapeId } from "tldraw";

import React, { useEffect, useRef, useState } from "react";
import { ClientOnly } from "remix-utils/client-only";

import type { ActionAlert } from "~/types/actions";

import { TldrawCanvas } from "~/components/canvas/TldrawCanvas";
import { Header } from "~/components/header/Header";
import OnboardingContainer from "~/components/onboarding/OnboardingContainer.client";
import ProjectList from "~/components/ProjectList";
import { Workbench } from "~/components/workbench/Workbench.client";
import { isDemoChat } from "~/lib/demo-content";
import { useChatPanelResize } from "~/lib/hooks/useChatPanelResize";
import { useFigmaIntegration } from "~/lib/hooks/useFigmaIntegration";
import { useFileUpload } from "~/lib/hooks/useFileUpload";
import { useNodeSelection } from "~/lib/hooks/useNodeSelection";
import { createProject } from "~/lib/supabase/projectService";
import { classNames } from "~/utils/classNames";

import styles from "./BaseChat.module.scss";
import { ChatActions } from "./ChatActions";
import ChatAlert from "./ChatAlert";
import { ChatInput } from "./ChatInput";
import { FigmaDialog } from "./FigmaDialog";
import { ImagePreview } from "./ImagePreview";
import { Messages } from "./Messages.client";
import { SelectedNodesDisplay } from "./SelectedNodesDisplay";
import { GithubChipPreview } from "./GithubChip";
import { TldrawPreview } from "./TldrawPreview";
import { isDemoMode } from '~/lib/config/features';
import { GithubMentionMenu } from './GithubMentionMenu';
import type { GitHubRepo } from '~/lib/github/types';
import { MOCK_REPOS } from '~/lib/github/types';
import { useTldrawScreenshot } from "~/lib/hooks/useTldrawScreenshot";
import { SpotEditOptionsMenu } from './SpotEditOptionsMenu';
import { selectionModeStore } from "~/lib/stores/selection";

type Attachment = {
  name: string;
  contentType: string;
  url: string;
};

type BaseChatProps = {
  textareaRef?: React.RefObject<HTMLTextAreaElement> | undefined;
  messageRef?: RefCallback<HTMLDivElement> | undefined;
  scrollRef?: RefCallback<HTMLDivElement> | undefined;
  showChat?: boolean;
  chatStarted?: boolean;
  isStreaming?: boolean;
  hasOperationsPending?: boolean;
  messages?: Message[];
  input?: string;
  handleStop?: () => void;
  sendMessage?: (
    event: React.UIEvent,
    message: {
      content: string;
      figmaData?: { code: string; image: string } | null;
      experimental_attachments?: Attachment[];
    },
  ) => void;
  handleInputChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  showWorkbench?: boolean;
  setShowWorkbench?: Dispatch<SetStateAction<boolean>>;
  actionAlert?: ActionAlert;
  clearAlert?: () => void;
  onFigmaDataChange?: (data: { code: string; image: string } | null) => void;
  selectedNodeId?: TLShapeId[];
  setSelectedNodeId?: (nodeIds: string[]) => void;
  nodes?: any[];
  // hiddenAttachmentsMap?: Record<string, Attachment[]>;
  onGithubRepoSelect?: (repo: GitHubRepo | null) => void;
};

// const TEXTAREA_MIN_HEIGHT = 100;

export const BaseChat = React.forwardRef<HTMLDivElement, BaseChatProps>(
  (
    {
      textareaRef,
      messageRef,
      scrollRef,
      showChat = true,
      chatStarted = false,
      isStreaming = false,
      hasOperationsPending = false,
      messages,
      input = "",
      sendMessage,
      handleInputChange,
      handleStop,
      showWorkbench,
      setShowWorkbench,
      actionAlert,
      clearAlert,
      onFigmaDataChange,
      selectedNodeId = [],
      setSelectedNodeId,
      // nodes = [],
      // hiddenAttachmentsMap,
      onGithubRepoSelect,
    },
    ref,
  ) => {
    const projectName = "Untitled";

    const {
      files,
      imagePreviews,
      isDragging,
      handleFiles,
      removeImage,
      handleDrop,
      handleDragOver,
      handleDragLeave,
      clearFiles,
      setImagePreviews,
    } = useFileUpload();

    const {
      isFigmaConnected,
      showDialog,
      accessTokenError,
      figmaImportError,
      accessToken,
      frameLink,
      isFigmaButtonDisabled,
      figmaData,
      figmaLoading,
      figmaDimensions,
      setShowDialog,
      setAccessToken,
      setFrameLink,
      clearFigmaData,
      handleDialogSubmit,
    } = useFigmaIntegration();

    // Move useChatPanelResize here
    const { chatWidth, isPanelCollapsed, handleMouseDown, COLLAPSED_WIDTH } = useChatPanelResize();

    const { tldrawEditor, setTldrawEditor, getDisplayName, getShapeData, getFilteredNodes }
      = useNodeSelection(selectedNodeId);

    const {
      screenshot,
      isLoading: screenshotLoading,
      clearScreenshot,
    } = useTldrawScreenshot(tldrawEditor);

    useEffect(() => {
      onFigmaDataChange?.(figmaData);
    }, [figmaData, onFigmaDataChange]);

    const handleSendMessage = async (event: React.UIEvent, messageInput?: string) => {
      if (isDemoMode() && !chatStarted) {
        window.location.href = '/chat/demo-storybook';
        return;
      }
      const finalInput = messageInput || input;

      // Combine regular files with screenshot
      const allAttachments = [...files];
      if (screenshot) {
        allAttachments.push({
          name: "canvas-screenshot.png",
          contentType: "image/png",
          url: screenshot,
        });
      }

      if (!chatStarted) {
        const newProject = await createProject(projectName);
        window.history.pushState({}, "", `/chat/${newProject.id}`);

        if (sendMessage) {
          sendMessage(event, {
            content: finalInput,
            figmaData,
            experimental_attachments: allAttachments,
          });
        }
      }
      else {
        if (sendMessage) {
          sendMessage(event, {
            content: finalInput,
            figmaData,
            experimental_attachments: allAttachments,
          });
        }
      }

      clearFiles();
      clearFigmaData();
      clearScreenshot();
    };

    const removeFigmaLogo = () => {
      setImagePreviews(prev => prev.filter(item => item !== "figma-logo"));
      clearFigmaData();
    };

    const handleRemoveNode = (nodeId: string) => {
      const newSelectedIds = selectedNodeId.filter(id => id !== nodeId);
      setSelectedNodeId?.(newSelectedIds);
    };

    const currentGithubRepoRef = useRef<GitHubRepo | null>(null);
    const [currentGithubRepo, setCurrentGithubRepo] = useState<GitHubRepo | null>(null);
    const [showGithubMenu, setShowGithubMenu] = isDemoMode() ? useState(false) : [false, () => {}];
    const [githubMenuPosition, setGithubMenuPosition] = isDemoMode() ? useState({ top: 0, left: 0 }) : [{ top: 0, left: 0 }, () => {}];
    const [githubFilterText, setGithubFilterText] = isDemoMode() ? useState('') : ['', () => {}];
    const [selectedIndex, setSelectedIndex] = isDemoMode() ? useState(0) : [0, () => {}];
    const [filteredRepos, setFilteredRepos] = isDemoMode() ? useState<GitHubRepo[]>(MOCK_REPOS) : [[], () => {}];
    const [mentionStartIndex, setMentionStartIndex] = isDemoMode() ? useState<number | null>(null) : [null, () => {}];

    // Spot edit menu states
    const [showSpotEditMenu, setShowSpotEditMenu] = useState(false);
    const [spotEditMenuPosition, setSpotEditMenuPosition] = useState({ top: 0, left: 0 });
    const [spotEditFilterText, setSpotEditFilterText] = useState('');
    const [spotEditSelectedIndex, setSpotEditSelectedIndex] = useState(0);
    const [spotEditMentionStartIndex, setSpotEditMentionStartIndex] = useState<number | null>(null);

    useEffect(() => {
      if (!isDemoMode()) return;
      if (!githubFilterText) {
        setFilteredRepos(MOCK_REPOS);
        return;
      }
      const filtered = MOCK_REPOS.filter((repo) => repo.fullName.toLowerCase().includes(githubFilterText.toLowerCase()));
      setFilteredRepos(filtered);
      setSelectedIndex(0);
    }, [githubFilterText]);

    const calculateMenuPosition = () => {
      if (!textareaRef?.current) return { top: 0, left: 0 };
      const textarea = textareaRef.current;
      const caretPosition = textarea.selectionEnd;
      const textBeforeCaret = textarea.value.substring(0, caretPosition);
      const lines = textBeforeCaret.split('\n');
      const currentLineNumber = lines.length - 1;
      const currentLineHeight = 24;
      const rect = textarea.getBoundingClientRect();
      const scrollTop = textarea.scrollTop;
      return {
        top: rect.top + currentLineNumber * currentLineHeight - scrollTop + 30,
        left: rect.left + 10,
      };
    };

    const calculateSpotEditMenuPosition = () => {
      if (!textareaRef?.current) return { top: 0, left: 0 };
      const textarea = textareaRef.current;
      const caretPosition = textarea.selectionEnd;
      const textBeforeCaret = textarea.value.substring(0, caretPosition);
      const lines = textBeforeCaret.split('\n');
      const currentLineNumber = lines.length - 1;
      const currentLineHeight = 24;
      const rect = textarea.getBoundingClientRect();
      const scrollTop = textarea.scrollTop;
      return {
        top: rect.top + currentLineNumber * currentLineHeight - scrollTop + 30,
        left: rect.left + 10,
      };
    };

    const handleTextareaChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = event.target.value;
      const lastChar = newValue[newValue.length - 1];

      if (!isDemoMode()) {
        handleInputChange?.(event);
        return;
      }

      if (lastChar === '/') {
        const position = calculateSpotEditMenuPosition();
        setSpotEditMenuPosition(position);
        setShowSpotEditMenu(true);
        setSpotEditFilterText('');
        setSpotEditMentionStartIndex(newValue.length - 1);
      } else if (showSpotEditMenu) {
        const slashIndex = newValue.lastIndexOf('/');
        if (slashIndex === -1) {
          setShowSpotEditMenu(false);
          setSpotEditMentionStartIndex(null);
        } else {
          const filterText = newValue.slice(slashIndex + 1);
          setSpotEditFilterText(filterText);
        }
      }

      if (lastChar === '@') {
        const position = calculateMenuPosition();
        setGithubMenuPosition(position);
        setShowGithubMenu(true);
        setGithubFilterText('');
        setMentionStartIndex(newValue.length - 1);
      } else if (showGithubMenu) {
        const atIndex = newValue.lastIndexOf('@');
        if (atIndex === -1) {
          setShowGithubMenu(false);
          setMentionStartIndex(null);
        } else {
          setGithubFilterText(newValue.slice(atIndex + 1));
        }
      }
      // If the mention is deleted, clear the repo ref
      if (currentGithubRepoRef.current && !newValue.includes(`@${currentGithubRepoRef.current.fullName}`)) {
        currentGithubRepoRef.current = null;
        setCurrentGithubRepo(null);
        onGithubRepoSelect?.(null);
      }
      handleInputChange?.(event);
    };

    const handleRepoSelect = (repo: GitHubRepo) => {
      if (!textareaRef?.current || mentionStartIndex === null) return;
      const textarea = textareaRef.current;
      const beforeMention = textarea.value.slice(0, mentionStartIndex);
      const afterMention = textarea.value.slice(textarea.selectionEnd);
      const newValue = `${beforeMention}@${repo.fullName} ${afterMention}`;
      const event = { target: { value: newValue } } as React.ChangeEvent<HTMLTextAreaElement>;
      handleInputChange?.(event);
      currentGithubRepoRef.current = repo;
      setCurrentGithubRepo(repo);
      onGithubRepoSelect?.(repo);
      setShowGithubMenu(false);
      setMentionStartIndex(null);
      setTimeout(() => {
        const newCursorPos = mentionStartIndex + repo.fullName.length + 2;
        textarea.selectionStart = newCursorPos;
        textarea.selectionEnd = newCursorPos;
      }, 0);
    };

    const handleSpotEditSelect = (option: any) => {
      if (!textareaRef?.current || spotEditMentionStartIndex === null) return;
      const textarea = textareaRef.current;
      const beforeSlash = textarea.value.slice(0, spotEditMentionStartIndex);
      const afterSlash = textarea.value.slice(textarea.selectionEnd);
      const newValue = `${beforeSlash}/${option.label} ${afterSlash}`;
      const event = { target: { value: newValue } } as React.ChangeEvent<HTMLTextAreaElement>;
      handleInputChange?.(event);

      // Update selection mode
      if (option.id === "animate") {
        selectionModeStore.setSelectionMode("animate");
      }

      setShowSpotEditMenu(false);
      setSpotEditMentionStartIndex(null);
      setTimeout(() => {
        const newCursorPos = spotEditMentionStartIndex + option.label.length + 2;
        textarea.selectionStart = newCursorPos;
        textarea.selectionEnd = newCursorPos;
      }, 0);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!isDemoMode()) return;

      const textarea = event.currentTarget;

      // Handle backspace for both mentions and spot edit
      if (event.key === 'Backspace' && textarea.selectionStart === textarea.selectionEnd) {
        const beforeCursor = textarea.value.slice(0, textarea.selectionStart);

        // Check for GitHub mention
        const mentionMatch = beforeCursor.match(/@[\w-]+\/[\w-]+$/);
        if (mentionMatch) {
          event.preventDefault();
          const newValue = textarea.value.slice(0, textarea.selectionStart - mentionMatch[0].length) + textarea.value.slice(textarea.selectionStart);
          const changeEvent = { target: { value: newValue } } as React.ChangeEvent<HTMLTextAreaElement>;
          handleInputChange?.(changeEvent);
          currentGithubRepoRef.current = null;
          setCurrentGithubRepo(null);
          onGithubRepoSelect?.(null);
          return;
        }

        // Check for spot edit
        const spotEditMatch = beforeCursor.match(/\/[a-z]+$/i);
        if (spotEditMatch) {
          event.preventDefault();
          const newValue = textarea.value.slice(0, textarea.selectionStart - spotEditMatch[0].length) + textarea.value.slice(textarea.selectionStart);
          const changeEvent = { target: { value: newValue } } as React.ChangeEvent<HTMLTextAreaElement>;
          handleInputChange?.(changeEvent);
          setShowSpotEditMenu(false);
          setSpotEditMentionStartIndex(null);
          return;
        }
      }

      if (event.key === 'Enter') {
        if (event.shiftKey) return;
        event.preventDefault();

        if (showGithubMenu && filteredRepos.length > 0) {
          const selectedRepo = filteredRepos[selectedIndex];
          handleRepoSelect(selectedRepo);
        } else if (showSpotEditMenu) {
          // Handle spot edit menu selection
          const spotEditOptions = [{ id: 'animate', label: 'animate', description: 'Add animations with a control panel' }];
          const filteredOptions = spotEditFilterText
            ? spotEditOptions.filter(option => option.label.toLowerCase().includes(spotEditFilterText.toLowerCase()))
            : spotEditOptions;

          if (filteredOptions[spotEditSelectedIndex]) {
            handleSpotEditSelect(filteredOptions[spotEditSelectedIndex]);
          }
        } else if (!showGithubMenu && !showSpotEditMenu) {
          handleSendMessage(event);
        }
      }

      // Handle GitHub menu navigation
      if (showGithubMenu) {
        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault();
            setSelectedIndex((i) => (i + 1) % filteredRepos.length);
            break;
          case 'ArrowUp':
            event.preventDefault();
            setSelectedIndex((i) => (i - 1 + filteredRepos.length) % filteredRepos.length);
            break;
          case 'Escape':
            event.preventDefault();
            setShowGithubMenu(false);
            break;
        }
      }

      // Handle spot edit menu navigation
      if (showSpotEditMenu) {
        const spotEditOptions = [{ id: 'animate', label: 'animate', description: 'Add animations with a control panel' }];
        const filteredOptions = spotEditFilterText
          ? spotEditOptions.filter(option => option.label.toLowerCase().includes(spotEditFilterText.toLowerCase()))
          : spotEditOptions;

        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault();
            setSpotEditSelectedIndex((i) => (i + 1) % filteredOptions.length);
            break;
          case 'ArrowUp':
            event.preventDefault();
            setSpotEditSelectedIndex((i) => (i - 1 + filteredOptions.length) % filteredOptions.length);
            break;
          case 'Escape':
            event.preventDefault();
            setShowSpotEditMenu(false);
            break;
        }
      }
    };

    return (
      <div
        ref={ref}
        className={classNames(
          styles.BaseChat,
          "relative flex h-full w-full overflow-hidden bg-fiddle-elements-background-depth-1",
        )}
        data-chat-visible={showChat}
        onDragOver={(event) => {
          if (!chatStarted) {
            handleDragOver(event);
          }
          else {
            event.preventDefault();
          }
        }}
        onDrop={(event) => {
          if (!chatStarted) {
            handleDrop(event);
          }
          else {
            event.preventDefault();
          }
        }}
        onDragLeave={(event) => {
          if (!chatStarted) {
            handleDragLeave(event);
          }
          else {
            event.preventDefault();
          }
        }}
      >

        {isDragging && !chatStarted && (
          <div className="fixed inset-0 backdrop-filter backdrop-blur-lg z-1000">
            <div className="fixed inset-0 m-5 flex items-center justify-center">
              <span className="text-4xl text-fiddle-elements-textPrimary">Drop it like it's hot</span>
            </div>
          </div>
        )}
        <div className="flex w-full h-full">
          <div className={classNames("flex-grow h-full", { hidden: !chatStarted })}>
            <ClientOnly>
              {() =>
                (messages && messages.length > 0) || chatStarted
                  ? (
                      <TldrawCanvas
                        key={isDemoChat(messages?.[0]?.id) ? "demo" : "regular"}
                        projectData={null}
                        initialDimensions={figmaDimensions}
                        onMount={editor => setTldrawEditor(editor)}
                        onNodeSelect={(nodeId) => {
                          if (nodeId) {
                            setSelectedNodeId?.([nodeId]);
                          }
                          else {
                            setSelectedNodeId?.([]);
                          }
                        }}
                        _sendMessage={(message: string) => {
                          sendMessage?.({} as React.UIEvent, { content: message });
                        }}
                        _isStreaming={isStreaming}
                      />
                    )
                  : null}
            </ClientOnly>
          </div>

          <div
            ref={scrollRef}
            className={classNames(
              styles.Chat,
              "flex flex-col h-full overflow-y-auto",
              chatStarted ? "border-l border-fiddle-elements-borderColor" : "mx-auto",
            )}
            style={{
              width: chatStarted ? `${chatWidth}px` : "100%",
              opacity: isPanelCollapsed && chatWidth <= COLLAPSED_WIDTH ? 0 : 1,
            }}
            onDragOver={(event) => {
              if (chatStarted) {
                handleDragOver(event);
              }
              else {
                event.preventDefault();
              }
            }}
            onDrop={(event) => {
              if (chatStarted) {
                handleDrop(event);
              }
              else {
                event.preventDefault();
              }
            }}
            onDragLeave={(event) => {
              if (chatStarted) {
                handleDragLeave(event);
              }
              else {
                event.preventDefault();
              }
            }}
          >
            <div
              className="absolute top-0 h-full w-2 cursor-ew-resize z-100 hover:bg-white/5 transition-colors"
              onMouseDown={handleMouseDown}
            />
            {!chatStarted && (
              <div id="intro" className="mt-[26vh] max-w-chat mx-auto">
                <h1 className="text-5xl text-center font-bold text-fiddle-elements-textPrimary mb-2">
                  What do you want to design today?
                </h1>
              </div>
            )}
            <div className="flex flex-col h-full">
              {/* Header */}
              {chatStarted && <Header setShowWorkbench={setShowWorkbench!} showWorkbench={showWorkbench!} chatWidth={chatWidth} isPanelCollapsed={isPanelCollapsed} />}
              {/* Onboarding Checklist */}
              {!isDemoMode() && (
                <ClientOnly>{() => <OnboardingContainer />}</ClientOnly>
              )}
              <div
                style={{ paddingTop: 'var(--header-height)' }}
                className={classNames({
                  "pt-6 px-6": !showWorkbench,
                  "h-full flex flex-col": chatStarted,
                })}
              >
                {!showWorkbench
                  ? (
                      <>
                        <ClientOnly>
                          {() => {
                            return chatStarted
                              ? (
                                  <>
                                    <Messages
                                      ref={messageRef}
                                      className="flex flex-col w-full flex-1 max-w-chat pb-6 mx-auto z-1"
                                      messages={messages}
                                      isStreaming={isStreaming}
                                    />
                                    {hasOperationsPending && !isStreaming && (
                                      <div className="flex items-center justify-center gap-2 py-2 px-4 mx-auto max-w-chat text-sm text-fiddle-elements-textSecondary bg-fiddle-elements-background-depth-2 rounded-lg mb-4">
                                        <div className="animate-spin w-4 h-4 border-2 border-fiddle-elements-textSecondary border-t-transparent rounded-full" />
                                        <span>Processing file operations...</span>
                                      </div>
                                    )}
                                    {actionAlert && !isStreaming && (
                                      <ChatAlert
                                        alert={actionAlert}
                                        clearAlert={() => clearAlert?.()}
                                        postMessage={(message) => {
                                          sendMessage?.({} as any, { content: message });
                                          clearAlert?.();
                                        }}
                                      />
                                    )}
                                  </>
                                )
                              : null;
                          }}
                        </ClientOnly>
                        <div
                          className={classNames("relative w-full max-w-chat mx-auto z-prompt", {
                            "sticky bottom-0": chatStarted,
                          })}
                        >
                          <div
                            className={classNames(
                              "shadow-sm border border-fiddle-elements-borderColor bg-fiddle-elements-prompt-background backdrop-filter backdrop-blur-[8px] rounded-lg overflow-hidden",
                            )}
                          >
                            {chatStarted && (imagePreviews.length > 0 || currentGithubRepo || screenshot || screenshotLoading) && (
                              <div className="flex items-center gap-2 px-4 pt-3">
                                {imagePreviews.length > 0 && (
                                  <ImagePreview
                                    images={imagePreviews}
                                    onRemove={removeImage}
                                    chatStarted={chatStarted}
                                    figmaLoading={figmaLoading}
                                    removeFigmaLogo={removeFigmaLogo}
                                    isInChat={true}
                                  />
                                )}
                                {(screenshot || screenshotLoading) && (
                                  <TldrawPreview
                                    screenshot={screenshot}
                                    onRemove={clearScreenshot}
                                    chatStarted={chatStarted}
                                    isInChat={true}
                                    isLoading={screenshotLoading}
                                  />
                                )}
                                {currentGithubRepo && (
                                  <GithubChipPreview
                                    repo={currentGithubRepo}
                                    onRemove={() => {
                                      currentGithubRepoRef.current = null;
                                      setCurrentGithubRepo(null);
                                      onGithubRepoSelect?.(null);
                                    }}
                                    chatStarted={chatStarted}
                                    isInChat={true}
                                  />
                                )}
                              </div>
                            )}
                            <SelectedNodesDisplay
                              selectedNodeIds={selectedNodeId}
                              getDisplayName={getDisplayName}
                              getShapeData={getShapeData}
                              getFilteredNodes={getFilteredNodes}
                              onRemoveNode={handleRemoveNode}
                              editor={tldrawEditor!}
                            />
                            <ChatInput
                              textareaRef={textareaRef}
                              input={input}
                              isStreaming={isStreaming}
                              figmaLoading={figmaLoading}
                              chatStarted={chatStarted}
                              onInputChange={handleInputChange}
                              onSendMessage={handleSendMessage}
                              onStop={handleStop}
                              onFilesPaste={handleFiles}
                              onKeyDown={handleKeyDown}
                              onChange={handleTextareaChange}
                              tldrawEditor={tldrawEditor}
                            />
                            <ChatActions
                              input={input}
                              chatStarted={chatStarted}
                              isFigmaConnected={isFigmaConnected}
                              isFigmaButtonDisabled={isFigmaButtonDisabled}
                              onFileSelect={handleFiles}
                              onFigmaClick={() => setShowDialog(true)}
                            />
                            {figmaImportError && (
                              <div className="text-orange-500 flex items-center gap-2 px-4 p-2 bg-orange-500/10">
                                {figmaImportError}
                              </div>
                            )}
                            {isFigmaButtonDisabled && (
                              <div className="text-blue-500 flex items-center gap-2 px-4 p-2 bg-blue-500/10">
                                Add an image of your user flow for best results!
                              </div>
                            )}
                            {!chatStarted && (imagePreviews.length > 0 || currentGithubRepo || screenshot || screenshotLoading) && (
                              <div className="flex items-center gap-2 px-4">
                                {imagePreviews.length > 0 && (
                                  <div
                                    className="w-auto image-previews flex flex-wrap"
                                  >
                                    <ImagePreview
                                      images={imagePreviews}
                                      onRemove={removeImage}
                                      chatStarted={chatStarted}
                                      figmaLoading={figmaLoading}
                                      removeFigmaLogo={removeFigmaLogo}
                                      isInChat={false}
                                    />
                                  </div>
                                )}
                                {(screenshot || screenshotLoading) && (
                                  <div
                                    className="w-auto tldraw-previews flex flex-wrap pb-2"
                                  >
                                    <TldrawPreview
                                      screenshot={screenshot}
                                      onRemove={clearScreenshot}
                                      chatStarted={chatStarted}
                                      isInChat={false}
                                      isLoading={screenshotLoading}
                                    />
                                  </div>
                                )}
                                {currentGithubRepo && (
                                  <div
                                    className="w-auto pb-4 github-previews flex flex-wrap"
                                  >
                                    <GithubChipPreview
                                      repo={currentGithubRepo}
                                      onRemove={() => {
                                        currentGithubRepoRef.current = null;
                                        setCurrentGithubRepo(null);
                                        onGithubRepoSelect?.(null);
                                      }}
                                      chatStarted={chatStarted}
                                      isInChat={false}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="bg-fiddle-elements-background-depth-1 pb-4"></div>
                          {chatStarted && (
                            <div className="bg-fiddle-elements-background-depth-1 pb-4 bottom-0 flex justify-between">
                              <span className="text-fiddle-elements-textTertiary text-xs">Model: Claude 3.7 Sonnet</span>
                              <span className="text-fiddle-elements-textTertiary text-xs flex gap-1 items-center">
                                Click
                                {" "}
                                <div className="i-ph:crosshair"></div>
                                {" "}
                                Edit for small changes
                              </span>
                            </div>
                          )}
                        </div>
                      </>
                    )
                  : (
                      <ClientOnly>{() => <Workbench chatStarted={chatStarted} isStreaming={isStreaming} />}</ClientOnly>
                    )}
              </div>
            </div>
            {!chatStarted && (
              <>
                <div className="relative w-full max-w-xl mx-auto mt-8 flex justify-center gap-4">
                  <button
                    onClick={() => {
                      window.location.href = `/chat/demo-react`;
                    }}
                    className="group flex items-center gap-2 justify-center bg-fiddle-elements-sidebar-buttonBackgroundDefault text-fiddle-elements-sidebar-buttonText hover:bg-fiddle-elements-sidebar-buttonBackgroundHover rounded-md p-2 transition-theme"
                  >
                    <span className="inline-block i-ph:plus scale-110" />
                    New Project
                  </button>
                  <button
                    onClick={() => {
                      window.location.href = "/chat/demo-project";
                    }}
                    className="group flex items-center gap-2 justify-center bg-fiddle-elements-sidebar-buttonBackgroundDefault text-fiddle-elements-sidebar-buttonText hover:bg-fiddle-elements-sidebar-buttonBackgroundHover rounded-md p-2 transition-theme"
                  >
                    <span className="inline-block i-fiddle:stars scale-110" />
                    Start with a demo project
                  </button>
                </div>
                <div id="examples" className="relative w-full max-w-xl mx-auto mt-8 flex justify-center">
                  <div className={classNames("flex flex-col space-y-2 items-center gap-4", { "opacity-0": isDemoMode() })}>
                    <p className="text-fiddle-elements-textPrimary text-4xl">Drafts</p>
                    <ProjectList />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        {showDialog && (
          <FigmaDialog
            open={showDialog}
            onClose={() => setShowDialog(false)}
            isFigmaConnected={isFigmaConnected}
            accessToken={accessToken}
            setAccessToken={setAccessToken}
            frameLink={frameLink}
            setFrameLink={setFrameLink}
            onSubmit={handleDialogSubmit}
            accessTokenError={accessTokenError}
          />
        )}

        {isDemoMode() && (
          <GithubMentionMenu
            isOpen={showGithubMenu}
            onSelect={handleRepoSelect}
            onClose={() => setShowGithubMenu(false)}
            filterText={githubFilterText}
            position={githubMenuPosition}
          />
        )}

        <SpotEditOptionsMenu
          isOpen={showSpotEditMenu}
          onSelect={handleSpotEditSelect}
          onClose={() => setShowSpotEditMenu(false)}
          filterText={spotEditFilterText}
          position={spotEditMenuPosition}
        />
      </div>
    );
  },
);

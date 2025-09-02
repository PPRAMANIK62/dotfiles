import type { Message } from "ai";

import { useCallback, useEffect, useRef, useState } from "react";

import { StreamingMessageParser } from "~/lib/runtime/message-parser";
import { workbenchStore } from "~/lib/stores/workbench";
import { createScopedLogger } from "~/utils/logger";

const logger = createScopedLogger("useMessageParser");

const messageParser = new StreamingMessageParser({
  callbacks: {
    onArtifactOpen: (data) => {
      logger.trace("onArtifactOpen", data);

      workbenchStore.showWorkbench.set(true);
      workbenchStore.addArtifact(data);
    },
    onArtifactClose: (data) => {
      logger.trace("onArtifactClose");

      workbenchStore.updateArtifact(data, { closed: true });
    },
    onActionOpen: (data) => {
      logger.trace("onActionOpen", data.action);

      if (data.action.type !== "shell") {
        workbenchStore.addAction(data);
      }
    },
    onActionClose: (data) => {
      logger.trace("onActionClose", data.action);

      if (data.action.type === "shell") {
        workbenchStore.addAction(data);
      }

      workbenchStore.runAction(data);
    },
  },
});

export function useMessageParser() {
  const [parsedMessages, setParsedMessages] = useState<{ [key: number]: string }>({});
  const [completedMessages, setCompletedMessages] = useState<Set<string>>(new Set());
  const [streamingPostContent, setStreamingPostContent] = useState<{ [messageId: string]: { content: string; position: number } }>({});
  const streamingTimeouts = useRef<{ [messageId: string]: NodeJS.Timeout }>({});

  const parseMessages = useCallback((messages: Message[], isLoading: boolean) => {
    let reset = false;

    if (import.meta.env.DEV && !isLoading) {
      reset = true;
      messageParser.reset();
    }

    for (const [index, message] of messages.entries()) {
      if (message.role === "assistant") {
        const newParsedContent = messageParser.parse(message.id, message.content);

        // Check if this message has completed operations
        const isCompleted = completedMessages.has(message.id);
        let postArtifactContent = "";

        if (isCompleted) {
          // Check if we're currently streaming this message's post-artifact content
          const streamingData = streamingPostContent[message.id];
          if (streamingData) {
            postArtifactContent = streamingData.content.slice(0, streamingData.position);
          } else {
            // Start streaming the post-artifact content
            const fullPostContent = messageParser.getPostArtifactContent(message.id);
            if (fullPostContent) {
              setStreamingPostContent(prev => ({
                ...prev,
                [message.id]: { content: fullPostContent, position: 0 }
              }));
            }
          }
        }

        setParsedMessages(prevParsed => ({
          ...prevParsed,
          [index]: !reset ? (prevParsed[index] || "") + newParsedContent + postArtifactContent : newParsedContent + postArtifactContent,
        }));
      }
    }
  }, [completedMessages, streamingPostContent]);

  // Stream post-artifact content character by character
  useEffect(() => {
    Object.entries(streamingPostContent).forEach(([messageId, data]) => {
      if (data.position < data.content.length) {
        // Clear any existing timeout for this message
        if (streamingTimeouts.current[messageId]) {
          clearTimeout(streamingTimeouts.current[messageId]);
        }

        // Set a new timeout to advance the streaming
        streamingTimeouts.current[messageId] = setTimeout(() => {
          setStreamingPostContent(prev => ({
            ...prev,
            [messageId]: {
              ...prev[messageId],
              position: prev[messageId].position + 1
            }
          }));
        }, 0.1); // Stream at ~50 characters per second
      } else {
        // Streaming complete, clean up
        if (streamingTimeouts.current[messageId]) {
          clearTimeout(streamingTimeouts.current[messageId]);
          delete streamingTimeouts.current[messageId];
        }

        // Release the content from the parser and clean up streaming state
        messageParser.releasePostArtifactContent(messageId);
        setStreamingPostContent(prev => {
          const newState = { ...prev };
          delete newState[messageId];
          return newState;
        });
      }
    });

    // Cleanup function
    return () => {
      Object.values(streamingTimeouts.current).forEach(timeout => clearTimeout(timeout));
    };
  }, [streamingPostContent]);

  const markMessageComplete = useCallback((messageId: string) => {
    setCompletedMessages(prev => new Set([...prev, messageId]));
  }, []);

  return { parsedMessages, parseMessages, markMessageComplete, completedMessages };
}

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
        const postArtifactContent = isCompleted ? messageParser.releasePostArtifactContent(message.id) : "";

        setParsedMessages(prevParsed => ({
          ...prevParsed,
          [index]: !reset ? (prevParsed[index] || "") + newParsedContent + postArtifactContent : newParsedContent + postArtifactContent,
        }));
      }
    }
  }, [completedMessages]);

  const markMessageComplete = useCallback((messageId: string) => {
    setCompletedMessages(prev => new Set([...prev, messageId]));
  }, []);

  return { parsedMessages, parseMessages, markMessageComplete, completedMessages };
}

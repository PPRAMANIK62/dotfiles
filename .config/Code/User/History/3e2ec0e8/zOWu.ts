import type { Message } from "ai";

import { useCallback, useState } from "react";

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

        // Check if this message has artifacts and operations are complete
        const hasArtifacts = messageParser.hasArtifacts(message.id);
        const isCompleted = completedMessages.has(message.id);
        const postArtifactStartPos = messageParser.getPostArtifactStartPosition(message.id);

        let finalContent = newParsedContent;

        // If message has artifacts but operations aren't complete,
        // only show content up to the post-artifact start position
        if (hasArtifacts && !isCompleted && postArtifactStartPos >= 0) {
          const contentUpToPostArtifact = message.content.substring(0, postArtifactStartPos);
          finalContent = messageParser.parse(message.id, contentUpToPostArtifact);
        }

        setParsedMessages(prevParsed => ({
          ...prevParsed,
          [index]: !reset ? finalContent : finalContent,
        }));
      }
    }
  }, [completedMessages]);

  const markMessageComplete = useCallback((messageId: string) => {
    setCompletedMessages(prev => new Set([...prev, messageId]));
  }, []);

  return { parsedMessages, parseMessages, markMessageComplete, completedMessages };
}

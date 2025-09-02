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
        // Check if this message has artifacts and operations are complete
        const hasArtifacts = messageParser.hasArtifacts(message.id);
        const isCompleted = completedMessages.has(message.id);
        const postArtifactStartPos = messageParser.getPostArtifactStartPosition(message.id);

        let contentToParse = message.content;

        // If message has artifacts but operations aren't complete,
        // only parse content up to the post-artifact start position
        if (hasArtifacts && !isCompleted && postArtifactStartPos >= 0 && !isLoading) {
          contentToParse = message.content.substring(0, postArtifactStartPos);
        }

        const newParsedContent = messageParser.parse(message.id, contentToParse);

        setParsedMessages(prevParsed => ({
          ...prevParsed,
          [index]: !reset ? newParsedContent : newParsedContent,
        }));
      }
    }
  }, [completedMessages]);

  const markMessageComplete = useCallback((messageId: string) => {
    setCompletedMessages(prev => new Set([...prev, messageId]));
  }, []);

  return { parsedMessages, parseMessages, markMessageComplete, completedMessages };
}

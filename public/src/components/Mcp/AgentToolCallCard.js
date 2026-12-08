import { useState } from "react";
import styles from "./AgentToolCallCard.module.css";
import { CheckIcon, ChevronRightIcon, CloseIcon, PlugIcon } from "../Ui/Icons";

const AgentToolCallCard = ({ toolCall, onApprove, onReject }) => {
  const [expanded, setExpanded] = useState(
    toolCall?.status === "approval" || toolCall?.status === "error"
  );

  if (!toolCall) return null;

  const status = toolCall.status || "done";
  const serverLabel = toolCall.serverName || toolCall.serverId || "MCP";
  const toolLabel = (toolCall.toolName || toolCall.fnName || "tool").replace(
    /_/g,
    " "
  );

  const argString =
    toolCall.args && Object.keys(toolCall.args).length > 0
      ? JSON.stringify(toolCall.args, null, 2)
      : "";

  const statusText =
    status === "running"
      ? "Running..."
      : status === "approval"
      ? "Approval needed"
      : status === "rejected"
      ? "Denied"
      : status === "error"
      ? "Error"
      : toolCall.durationMs
      ? `${toolCall.durationMs}ms`
      : "Done";

  return (
    <div
      className={`${styles["tool-card"]} ${
        status === "approval" ? styles["tool-card-approval"] : ""
      }`}
    >
      <button
        type="button"
        className={styles["tool-row"]}
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <ChevronRightIcon
          size={14}
          className={`${styles["chevron"]} ${
            expanded ? styles["chevron-open"] : ""
          }`}
        />
        <span
          className={`${styles["status-dot"]} ${styles[`dot-${status}`] || ""}`}
          aria-hidden="true"
        />
        <PlugIcon size={13} className={styles["plug-icon"]} />
        <span className={styles["tool-name"]}>
          <strong>{serverLabel}</strong>
          <span className={styles["sep"]}>/</span>
          <span>{toolLabel}</span>
        </span>
        <span
          className={`${styles["status-badge"]} ${styles[`badge-${status}`] || ""}`}
        >
          {statusText}
        </span>
      </button>

      {status === "approval" && (
        <div className={styles["approval-bar"]}>
          <span className={styles["approval-hint"]}>
            Allow Antaryami to run this MCP tool?
          </span>
          <div className={styles["approval-actions"]}>
            <button
              type="button"
              className={styles["reject-btn"]}
              onClick={() => onReject?.()}
            >
              <CloseIcon size={13} />
              <span>Deny</span>
            </button>
            <button
              type="button"
              className={styles["approve-btn"]}
              onClick={() => onApprove?.()}
            >
              <CheckIcon size={13} />
              <span>Allow & Run</span>
            </button>
          </div>
        </div>
      )}

      {expanded && (argString || toolCall.output || toolCall.error) && (
        <div className={styles["tool-body"]}>
          {argString && (
            <div className={styles["body-section"]}>
              <span className={styles["body-label"]}>Arguments</span>
              <pre>{argString}</pre>
            </div>
          )}
          {(toolCall.output || toolCall.error) && (
            <div className={styles["body-section"]}>
              <span className={styles["body-label"]}>
                {toolCall.error ? "Error" : "Result"}
              </span>
              <pre className={toolCall.error ? styles["error-pre"] : ""}>
                {toolCall.error || toolCall.output}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AgentToolCallCard;

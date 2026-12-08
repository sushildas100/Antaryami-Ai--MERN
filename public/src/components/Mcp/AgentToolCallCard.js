import { useState } from "react";
import styles from "./AgentToolCallCard.module.css";
import {
  BrainIcon,
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  GlobeIcon,
  PlugIcon,
  TerminalIcon,
} from "../Ui/Icons";

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function inferStepMeta(toolCall) {
  const kind =
    toolCall.kind ||
    (toolCall.toolName === "thought"
      ? "thought"
      : toolCall.serverId === "antaryami-web"
      ? "search"
      : "mcp");

  if (toolCall.actionLabel) {
    return {
      kind,
      verb: toolCall.actionLabel,
      detail: toolCall.argPreview || "",
    };
  }

  const tool = String(toolCall.toolName || toolCall.fnName || "tool");
  const verbMap = {
    wikipedia_search: "Searched Web",
    get_weather: "Checked Weather",
    get_current_time: "Checked Time",
    calculate: "Calculated",
    create_note: "Saved Note",
    list_notes: "Listed Notes",
    search_notes: "Searched Notes",
    delete_note: "Deleted Note",
    set_theme: "Updated Theme",
    list_themes: "Listed Themes",
    beep_react: "Beep Reacted",
  };
  const verb = verbMap[tool] || toolCall.serverName || tool.replace(/_/g, " ");
  const args = toolCall.args || {};
  const firstArg =
    args.query ||
    args.city ||
    args.expression ||
    args.title ||
    args.themeId ||
    args.timeZone ||
    Object.values(args).find((v) => typeof v === "string" || typeof v === "number") ||
    "";

  return {
    kind,
    verb,
    detail: String(firstArg || (verbMap[tool] ? "" : tool.replace(/_/g, " "))).trim(),
  };
}

const AgentToolCallCard = ({ toolCall, onApprove, onReject }) => {
  const [expanded, setExpanded] = useState(
    toolCall?.status === "approval" || toolCall?.status === "error"
  );

  if (!toolCall) return null;

  const status = toolCall.status || "done";
  const isThought = toolCall.kind === "thought" || toolCall.toolName === "thought";
  const { kind, verb, detail } = inferStepMeta(toolCall);

  const argString =
    !isThought && toolCall.args && Object.keys(toolCall.args).length > 0
      ? JSON.stringify(toolCall.args, null, 2)
      : "";

  const durationLabel = formatDuration(toolCall.durationMs);
  const badgeText =
    status === "running"
      ? "running"
      : status === "approval"
      ? "approve?"
      : status === "rejected"
      ? "denied"
      : status === "error"
      ? "error"
      : "done";

  const IconComp =
    kind === "thought"
      ? BrainIcon
      : kind === "search" || kind === "weather" || kind === "clock" || kind === "calc"
      ? GlobeIcon
      : kind === "mcp"
      ? TerminalIcon
      : PlugIcon;

  const badgeIconClass =
    status === "running" || status === "approval"
      ? styles["icon-running"]
      : status === "error" || status === "rejected"
      ? styles["icon-error"]
      : kind === "thought"
      ? styles["icon-thought"]
      : kind === "notes" || kind === "theme" || kind === "beep"
      ? styles["icon-builtin"]
      : styles["icon-mcp"];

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
          size={12}
          className={`${styles["chevron"]} ${
            expanded ? styles["chevron-open"] : ""
          }`}
        />

        <span className={`${styles["step-icon-box"]} ${badgeIconClass}`}>
          <IconComp size={12} />
        </span>

        <span className={styles["tool-summary"]}>
          <strong className={styles["tool-verb"]}>{verb}</strong>
          {detail && (
            <span
              className={`${styles["tool-detail"]} ${
                isThought ? styles["detail-thought"] : styles["detail-mono"]
              }`}
            >
              {isThought ? `· ${detail}` : detail}
            </span>
          )}
        </span>

        {!isThought && (
          <span className={styles["row-right"]}>
            {durationLabel && (
              <span className={styles["duration-text"]}>{durationLabel}</span>
            )}
            <span
              className={`${styles["status-badge"]} ${
                styles[`badge-${status}`] || styles["badge-done"]
              }`}
            >
              {badgeText}
            </span>
          </span>
        )}
      </button>

      {status === "approval" && (
        <div className={styles["approval-bar"]}>
          <span className={styles["approval-hint"]}>
            Allow Antaryami to run {verb}?
          </span>
          <div className={styles["approval-actions"]}>
            <button
              type="button"
              className={styles["reject-btn"]}
              onClick={() => onReject?.()}
            >
              <CloseIcon size={12} />
              <span>Deny</span>
            </button>
            <button
              type="button"
              className={styles["approve-btn"]}
              onClick={() => onApprove?.()}
            >
              <CheckIcon size={12} />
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
                {isThought
                  ? "Reasoning Summary"
                  : toolCall.error
                  ? "Error"
                  : "Output"}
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

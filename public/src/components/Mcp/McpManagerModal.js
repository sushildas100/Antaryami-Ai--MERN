import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import styles from "./McpManagerModal.module.css";
import { mcpAction } from "../../store/mcp";
import { MCP_CATALOG } from "../../mcp/mcpPresets";
import {
  discoverMcpServer,
  exportMcpConfigJson,
  parseMcpConfigJson,
} from "../../mcp/mcpRuntime";
import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  GlobeIcon,
  PlugIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  SparkleIcon,
  StoreIcon,
  TerminalIcon,
  TrashIcon,
} from "../Ui/Icons";

function parseKeyValueLines(text, sep = ":") {
  const out = {};
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.includes(sep)) continue;
    const idx = line.indexOf(sep);
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

function formatKeyValueLines(obj, sep = ": ") {
  if (!obj || typeof obj !== "object") return "";
  return Object.entries(obj)
    .map(([k, v]) => `${k}${sep}${v}`)
    .join("\n");
}

const EMPTY_DRAFT = {
  id: "",
  name: "",
  mode: "http", // http | sse | stdio | raw
  url: "",
  headersText: "",
  command: "npx",
  args: "",
  cwd: "",
  envText: "",
  rawJson: "",
  isNew: true,
};

const McpManagerModal = () => {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.mcp.isModalOpen);
  const servers = useSelector((state) => state.mcp.servers);
  const approvalPolicy = useSelector((state) => state.mcp.approvalPolicy);

  const [tab, setTab] = useState("servers"); // servers | catalog | editor
  const [expandedServers, setExpandedServers] = useState({});
  const [testingId, setTestingId] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCat, setCatalogCat] = useState("all");
  const [readmeOpenId, setReadmeOpenId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  if (!isOpen) return null;

  const activeServerCount = servers.filter((s) => s.enabled).length;
  const activeToolCount = servers.reduce(
    (sum, s) =>
      s.enabled
        ? sum + (s.tools || []).filter((t) => t.enabled !== false).length
        : sum,
    0
  );

  const runDiscovery = async (server) => {
    setTestingId(server.id);
    setBanner({ type: "", text: "" });
    dispatch(
      mcpAction.setServerDiscoveryState({
        serverId: server.id,
        status: "testing",
      })
    );
    try {
      const res = await discoverMcpServer(server);
      dispatch(
        mcpAction.setServerDiscoveryState({
          serverId: server.id,
          status: "connected",
          tools: res.tools || [],
          resources: res.resources || [],
          prompts: res.prompts || [],
        })
      );
      setBanner({
        type: "ok",
        text: `Connected to "${server.name}" (${res.tools?.length || 0} tools discovered).`,
      });
    } catch (err) {
      dispatch(
        mcpAction.setServerDiscoveryState({
          serverId: server.id,
          status: "error",
          error: err?.message || "Connection failed.",
        })
      );
      setBanner({
        type: "err",
        text: `${server.name}: ${err?.message || "Connection failed."}`,
      });
    } finally {
      setTestingId("");
    }
  };

  const openEditor = (existing = null, forcedMode = null) => {
    setBanner({ type: "", text: "" });
    if (!existing) {
      setDraft({
        ...EMPTY_DRAFT,
        mode: forcedMode || "http",
        rawJson:
          forcedMode === "raw"
            ? exportMcpConfigJson(servers)
            : '{\n  "mcpServers": {\n    "my-server": {\n      "url": "https://example.com/mcp",\n      "transport": "http"\n    }\n  }\n}',
      });
    } else {
      setDraft({
        id: existing.id,
        name: existing.name || "",
        mode: forcedMode || existing.transport || "http",
        url: existing.url || "",
        headersText: formatKeyValueLines(existing.headers, ": "),
        command: existing.command || "npx",
        args: existing.args || "",
        cwd: existing.cwd || "",
        envText: formatKeyValueLines(existing.env, "="),
        rawJson: exportMcpConfigJson(servers),
        isNew: false,
      });
    }
    setTab("editor");
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    setBanner({ type: "", text: "" });

    if (draft.mode === "raw") {
      try {
        const parsedServers = parseMcpConfigJson(draft.rawJson);
        if (!parsedServers.length) {
          throw new Error("No valid entries found in mcpServers JSON.");
        }
        dispatch(mcpAction.mergeRawServers(parsedServers));
        setTab("servers");
        setBanner({
          type: "ok",
          text: `Imported ${parsedServers.length} server(s) from mcp_config.json.`,
        });
        for (const srv of parsedServers) {
          runDiscovery(srv);
        }
      } catch (err) {
        setBanner({ type: "err", text: err?.message || "Invalid JSON config." });
      }
      return;
    }

    const name = draft.name.trim();
    if (!name) {
      setBanner({ type: "err", text: "Server name is required." });
      return;
    }

    const id =
      draft.id ||
      `mcp_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36)}`;

    let serverObj;
    if (draft.mode === "stdio") {
      if (!draft.command.trim()) {
        setBanner({ type: "err", text: "Command is required for Stdio." });
        return;
      }
      serverObj = {
        id,
        name,
        subtitle: `Stdio · ${draft.command.trim()}`,
        transport: "stdio",
        command: draft.command.trim(),
        args: draft.args.trim(),
        cwd: draft.cwd.trim(),
        env: parseKeyValueLines(draft.envText, "="),
        enabled: true,
        status: "idle",
        tools: [],
      };
    } else {
      if (!draft.url.trim()) {
        setBanner({ type: "err", text: "Endpoint URL is required." });
        return;
      }
      serverObj = {
        id,
        name,
        subtitle: `Remote · ${draft.url.trim()}`,
        transport: draft.mode === "sse" ? "sse" : "http",
        url: draft.url.trim(),
        headers: parseKeyValueLines(draft.headersText, ":"),
        enabled: true,
        status: "idle",
        tools: [],
      };
    }

    dispatch(mcpAction.upsertServer(serverObj));
    setExpandedServers((prev) => ({ ...prev, [id]: true }));
    setTab("servers");
    await runDiscovery(serverObj);
  };

  const handleInstallCatalogItem = async (item) => {
    const existing = servers.find((s) => s.id === item.id);
    if (existing) {
      if (existing.transport === "http" || existing.transport === "stdio") {
        openEditor(existing);
      }
      return;
    }

    const cfg = {
      ...item.config,
      enabled: true,
      status: item.config.transport === "builtin" ? "connected" : "idle",
      tools: item.config.tools ? [...item.config.tools] : [],
    };
    dispatch(mcpAction.upsertServer(cfg));
    setExpandedServers((prev) => ({ ...prev, [cfg.id]: true }));

    const needsHeaderKey = Object.values(cfg.headers || {}).some((v) => v === "") ||
      Object.values(cfg.env || {}).some((v) => v === "");

    if (needsHeaderKey) {
      openEditor(cfg);
      setBanner({
        type: "ok",
        text: `Added "${cfg.name}". Enter your API key/token below and click Save.`,
      });
      return;
    }

    setTab("servers");
    await runDiscovery(cfg);
  };

  const filteredCatalog = MCP_CATALOG.filter((item) => {
    if (catalogCat !== "all" && item.category !== catalogCat) return false;
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  const renderTransportBadge = (t) => {
    if (t === "builtin") {
      return (
        <span className={`${styles["type-pill"]} ${styles["pill-builtin"]}`}>
          <SparkleIcon size={11} />
          <span>Built-in</span>
        </span>
      );
    }
    if (t === "stdio") {
      return (
        <span className={`${styles["type-pill"]} ${styles["pill-stdio"]}`}>
          <TerminalIcon size={11} />
          <span>Stdio</span>
        </span>
      );
    }
    return (
      <span className={`${styles["type-pill"]} ${styles["pill-http"]}`}>
        <GlobeIcon size={11} />
        <span>{t === "sse" ? "SSE" : "HTTP"}</span>
      </span>
    );
  };

  return (
    <div
      className={styles["backdrop"]}
      role="dialog"
      aria-modal="true"
      aria-label="MCP Servers Manager"
      onClick={() => dispatch(mcpAction.setModalOpen(false))}
    >
      <div className={styles["modal"]} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles["header"]}>
          <div className={styles["title-group"]}>
            <div className={styles["title-icon"]}>
              <PlugIcon size={19} />
            </div>
            <div>
              <h3>MCP Servers &amp; Tools</h3>
              <p>
                {activeServerCount} active server
                {activeServerCount === 1 ? "" : "s"} · {activeToolCount} tool
                {activeToolCount === 1 ? "" : "s"} ready for Gemini
              </p>
            </div>
          </div>

          <div className={styles["header-right"]}>
            <div className={styles["policy-switch"]} title="Tool permission mode">
              <button
                type="button"
                className={approvalPolicy === "auto" ? styles["policy-active"] : ""}
                onClick={() => dispatch(mcpAction.setApprovalPolicy("auto"))}
              >
                Auto-run
              </button>
              <button
                type="button"
                className={approvalPolicy === "ask" ? styles["policy-active"] : ""}
                onClick={() => dispatch(mcpAction.setApprovalPolicy("ask"))}
              >
                Ask first
              </button>
            </div>

            <button
              type="button"
              className={styles["close-btn"]}
              onClick={() => dispatch(mcpAction.setModalOpen(false))}
              aria-label="Close MCP manager"
            >
              <CloseIcon size={17} />
            </button>
          </div>
        </div>

        {/* Nav Tabs */}
        <div className={styles["nav-row"]}>
          <div className={styles["tabs"]} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "servers"}
              className={`${styles["tab-btn"]} ${
                tab === "servers" ? styles["tab-active"] : ""
              }`}
              onClick={() => setTab("servers")}
            >
              <PlugIcon size={14} />
              <span>Servers ({servers.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "catalog"}
              className={`${styles["tab-btn"]} ${
                tab === "catalog" ? styles["tab-active"] : ""
              }`}
              onClick={() => setTab("catalog")}
            >
              <StoreIcon size={14} />
              <span>Catalog ({MCP_CATALOG.length})</span>
            </button>
          </div>

          <div className={styles["nav-actions"]}>
            <button
              type="button"
              className={styles["raw-btn"]}
              onClick={() => openEditor(null, "raw")}
            >
              Raw JSON
            </button>
            <button
              type="button"
              className={styles["add-btn"]}
              onClick={() => openEditor(null, "http")}
            >
              <PlusIcon size={14} />
              <span>Add Server</span>
            </button>
          </div>
        </div>

        {banner.text && (
          <div
            className={`${styles["banner"]} ${
              banner.type === "err" ? styles["banner-err"] : styles["banner-ok"]
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner({ type: "", text: "" })}
            >
              <CloseIcon size={12} />
            </button>
          </div>
        )}

        {/* Body */}
        <div className={styles["body"]}>
          {tab === "servers" && (
            <>
              <div className={styles["presets-strip"]}>
                <span className={styles["strip-label"]}>Quick Add:</span>
                {MCP_CATALOG.slice(0, 7).map((preset) => {
                  const installed = servers.some((s) => s.id === preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`${styles["preset-chip"]} ${
                        installed ? styles["preset-installed"] : ""
                      }`}
                      onClick={() => handleInstallCatalogItem(preset)}
                    >
                      {installed ? <CheckIcon size={12} /> : <PlusIcon size={12} />}
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>

              {servers.length === 0 ? (
                <div className={styles["empty-box"]}>
                  <PlugIcon size={24} />
                  <p>No MCP servers configured.</p>
                  <span>
                    Browse the Catalog to add built-in tools or connect remote
                    HTTP/SSE &amp; Stdio MCP servers.
                  </span>
                </div>
              ) : (
                <div className={styles["server-list"]}>
                  {servers.map((srv) => {
                    const isExpanded = Boolean(expandedServers[srv.id]);
                    const toolCount = (srv.tools || []).length;
                    const enabledCount = (srv.tools || []).filter(
                      (t) => t.enabled !== false
                    ).length;

                    return (
                      <div key={srv.id} className={styles["server-card"]}>
                        <div className={styles["server-head"]}>
                          <button
                            type="button"
                            className={styles["server-expand-btn"]}
                            onClick={() =>
                              setExpandedServers((p) => ({
                                ...p,
                                [srv.id]: !p[srv.id],
                              }))
                            }
                          >
                            <ChevronRightIcon
                              size={15}
                              className={`${styles["chevron"]} ${
                                isExpanded ? styles["chevron-open"] : ""
                              }`}
                            />
                            <span
                              className={`${styles["srv-dot"]} ${
                                !srv.enabled
                                  ? styles["dot-off"]
                                  : srv.status === "error"
                                  ? styles["dot-err"]
                                  : srv.status === "testing"
                                  ? styles["dot-busy"]
                                  : styles["dot-ok"]
                              }`}
                            />
                            <div className={styles["server-info"]}>
                              <div className={styles["server-title-row"]}>
                                <strong>{srv.name}</strong>
                                {renderTransportBadge(srv.transport)}
                                <span className={styles["tool-count-pill"]}>
                                  {enabledCount}/{toolCount} tools
                                </span>
                              </div>
                              <span className={styles["server-sub"]}>
                                {srv.lastError ||
                                  srv.subtitle ||
                                  srv.url ||
                                  srv.command}
                              </span>
                            </div>
                          </button>

                          <div className={styles["server-controls"]}>
                            <button
                              type="button"
                              className={styles["icon-action"]}
                              onClick={() => runDiscovery(srv)}
                              title="Test & refresh tools"
                              aria-label={`Refresh tools for ${srv.name}`}
                            >
                              <RefreshIcon
                                size={14}
                                className={
                                  testingId === srv.id ? styles["spin"] : ""
                                }
                              />
                            </button>

                            {srv.transport !== "builtin" && (
                              <button
                                type="button"
                                className={styles["text-action"]}
                                onClick={() => openEditor(srv)}
                              >
                                Edit
                              </button>
                            )}

                            <button
                              type="button"
                              className={styles["icon-action-danger"]}
                              onClick={() => setConfirmDeleteId(srv.id)}
                              aria-label={`Remove ${srv.name}`}
                              title="Remove server"
                            >
                              <TrashIcon size={14} />
                            </button>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={srv.enabled}
                              className={`${styles["switch-pill"]} ${
                                srv.enabled ? styles["switch-on"] : ""
                              }`}
                              onClick={() =>
                                dispatch(mcpAction.toggleServerEnabled(srv.id))
                              }
                            >
                              {srv.enabled ? "ON" : "OFF"}
                            </button>
                          </div>
                        </div>

                        {confirmDeleteId === srv.id && (
                          <div className={styles["confirm-delete"]}>
                            <span>
                              Remove <strong>{srv.name}</strong> from MCP config?
                            </span>
                            <div>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId("")}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className={styles["confirm-del-btn"]}
                                onClick={() => {
                                  dispatch(mcpAction.removeServer(srv.id));
                                  setConfirmDeleteId("");
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        )}

                        {isExpanded && (
                          <div className={styles["tools-panel"]}>
                            {toolCount === 0 ? (
                              <p className={styles["no-tools-note"]}>
                                No tools discovered yet — click Refresh to
                                inspect this server.
                              </p>
                            ) : (
                              (srv.tools || []).map((tool) => {
                                const params = Object.keys(
                                  tool.inputSchema?.properties || {}
                                );
                                const isToolOn = tool.enabled !== false;
                                return (
                                  <div
                                    key={tool.name}
                                    className={styles["tool-item"]}
                                  >
                                    <div className={styles["tool-meta"]}>
                                      <div className={styles["tool-name-line"]}>
                                        <code>{tool.name}</code>
                                        {params.length > 0 && (
                                          <span className={styles["params-tag"]}>
                                            ({params.join(", ")})
                                          </span>
                                        )}
                                      </div>
                                      {tool.description && (
                                        <p>{tool.description}</p>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      className={`${styles["mini-switch"]} ${
                                        isToolOn ? styles["mini-switch-on"] : ""
                                      }`}
                                      onClick={() =>
                                        dispatch(
                                          mcpAction.toggleToolEnabled({
                                            serverId: srv.id,
                                            toolName: tool.name,
                                          })
                                        )
                                      }
                                    >
                                      {isToolOn ? "Active" : "Muted"}
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "catalog" && (
            <div className={styles["catalog-wrap"]}>
              <div className={styles["catalog-toolbar"]}>
                <div className={styles["search-wrap"]}>
                  <SearchIcon size={14} className={styles["search-icon"]} />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search MCP integrations (Context7, DeepWiki, Stitch, Notes...)"
                  />
                </div>
                <div className={styles["cat-filters"]}>
                  {[
                    { id: "all", label: "All" },
                    { id: "builtin", label: "Built-in" },
                    { id: "remote", label: "Remote HTTP" },
                    { id: "stdio", label: "Local Stdio" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`${styles["cat-pill"]} ${
                        catalogCat === c.id ? styles["cat-pill-active"] : ""
                      }`}
                      onClick={() => setCatalogCat(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles["catalog-grid"]}>
                {filteredCatalog.map((item) => {
                  const installed = servers.some((s) => s.id === item.id);
                  const readmeOpen = readmeOpenId === item.id;
                  return (
                    <div key={item.id} className={styles["catalog-card"]}>
                      <div className={styles["catalog-head"]}>
                        <div>
                          <div className={styles["catalog-title-line"]}>
                            <strong>{item.name}</strong>
                            <span className={styles["trust-badge"]}>
                              {item.trust}
                            </span>
                          </div>
                          <span className={styles["catalog-sub"]}>
                            {item.subtitle}
                          </span>
                        </div>
                        {renderTransportBadge(item.config.transport)}
                      </div>

                      <p className={styles["catalog-desc"]}>
                        {item.description}
                      </p>

                      {readmeOpen && (
                        <pre className={styles["readme-box"]}>
                          {item.readme}
                        </pre>
                      )}

                      <div className={styles["catalog-footer"]}>
                        <button
                          type="button"
                          className={styles["readme-btn"]}
                          onClick={() =>
                            setReadmeOpenId(readmeOpen ? "" : item.id)
                          }
                        >
                          {readmeOpen ? "Hide README" : "README"}
                        </button>
                        <button
                          type="button"
                          className={`${styles["install-btn"]} ${
                            installed ? styles["installed-btn"] : ""
                          }`}
                          onClick={() => handleInstallCatalogItem(item)}
                        >
                          {installed ? (
                            <>
                              <CheckIcon size={13} />
                              <span>
                                {item.category === "builtin"
                                  ? "Installed"
                                  : "Configure"}
                              </span>
                            </>
                          ) : (
                            <>
                              <PlusIcon size={13} />
                              <span>Install</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "editor" && (
            <form className={styles["editor-form"]} onSubmit={handleSaveDraft}>
              <div className={styles["mode-tabs"]}>
                {[
                  { id: "http", label: "HTTP (Streamable)" },
                  { id: "sse", label: "SSE Endpoint" },
                  { id: "stdio", label: "Stdio Process" },
                  { id: "raw", label: "Raw mcp_config.json" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`${styles["mode-tab"]} ${
                      draft.mode === m.id ? styles["mode-tab-active"] : ""
                    }`}
                    onClick={() => setDraft((d) => ({ ...d, mode: m.id }))}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {draft.mode === "raw" ? (
                <div className={styles["field-col"]}>
                  <div className={styles["raw-head"]}>
                    <label htmlFor="mcp-raw-json">
                      Standard <code>mcpServers</code> JSON
                    </label>
                    <button
                      type="button"
                      className={styles["format-btn"]}
                      onClick={() => {
                        try {
                          const fmt = JSON.stringify(
                            JSON.parse(draft.rawJson),
                            null,
                            2
                          );
                          setDraft((d) => ({ ...d, rawJson: fmt }));
                        } catch (err) {
                          setBanner({
                            type: "err",
                            text: err?.message || "Invalid JSON",
                          });
                        }
                      }}
                    >
                      Format JSON
                    </button>
                  </div>
                  <textarea
                    id="mcp-raw-json"
                    rows={11}
                    className={styles["code-input"]}
                    value={draft.rawJson}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, rawJson: e.target.value }))
                    }
                  />
                </div>
              ) : (
                <>
                  <div className={styles["field-col"]}>
                    <label>Server Name *</label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, name: e.target.value }))
                      }
                      placeholder="e.g. context7, stitch, github, filesystem"
                    />
                  </div>

                  {draft.mode === "stdio" ? (
                    <>
                      <div className={styles["field-row"]}>
                        <div className={styles["field-col"]}>
                          <label>Command *</label>
                          <input
                            type="text"
                            value={draft.command}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                command: e.target.value,
                              }))
                            }
                            placeholder="npx, node, python3, uvx"
                          />
                        </div>
                        <div className={styles["field-col"]}>
                          <label>Working Directory (optional)</label>
                          <input
                            type="text"
                            value={draft.cwd}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, cwd: e.target.value }))
                            }
                            placeholder="~/projects/app"
                          />
                        </div>
                      </div>

                      <div className={styles["field-col"]}>
                        <label>Arguments (space separated)</label>
                        <input
                          type="text"
                          value={draft.args}
                          onChange={(e) =>
                            setDraft((d) => ({ ...d, args: e.target.value }))
                          }
                          placeholder="-y @modelcontextprotocol/server-filesystem ."
                        />
                      </div>

                      <div className={styles["field-col"]}>
                        <label>Environment Variables (KEY=VALUE per line)</label>
                        <textarea
                          rows={3}
                          className={styles["code-input"]}
                          value={draft.envText}
                          onChange={(e) =>
                            setDraft((d) => ({ ...d, envText: e.target.value }))
                          }
                          placeholder={"API_KEY=xyz\nDEBUG=true"}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className={styles["field-col"]}>
                        <label>
                          {draft.mode === "sse"
                            ? "SSE Endpoint URL *"
                            : "Streamable HTTP Endpoint URL *"}
                        </label>
                        <input
                          type="url"
                          value={draft.url}
                          onChange={(e) =>
                            setDraft((d) => ({ ...d, url: e.target.value }))
                          }
                          placeholder="https://mcp.context7.com/mcp"
                        />
                      </div>

                      <div className={styles["field-col"]}>
                        <label>HTTP Headers (Header: Value per line)</label>
                        <textarea
                          rows={3}
                          className={styles["code-input"]}
                          value={draft.headersText}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              headersText: e.target.value,
                            }))
                          }
                          placeholder={"Authorization: Bearer ...\nX-Goog-Api-Key: ..."}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              <div className={styles["editor-actions"]}>
                <button
                  type="button"
                  className={styles["cancel-btn"]}
                  onClick={() => setTab("servers")}
                >
                  Cancel
                </button>
                <button type="submit" className={styles["save-btn"]}>
                  {draft.mode === "raw"
                    ? "Import & Connect"
                    : "Save & Discover Tools"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default McpManagerModal;

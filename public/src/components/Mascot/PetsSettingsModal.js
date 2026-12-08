import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import ToggleButton from "../SettingSection/ToggleButton";
import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  SettingsIcon,
} from "../Ui/Icons";
import PetPreviewCanvas from "./PetPreviewCanvas";
import {
  detectPowerPreset,
  getPetDisplayName,
  getPetLook,
  getPetMeta,
  getPetSpecialLabel,
  IDLE_FPS_OPTIONS,
  MOVE_FPS_OPTIONS,
  PET_KINDS,
  PET_POWER_PRESETS,
  REST_AFTER_OPTIONS,
  SLEEP_AFTER_OPTIONS,
} from "./petKinds";
import styles from "./PetsSettingsModal.module.css";

const formatDurationChip = (sec) => {
  if (!sec || sec <= 0) return "Never";
  if (sec < 60) return `${sec} s`;
  return `${sec / 60} min`;
};

const ACTIVITY_OPTIONS = ["Off", "Rare", "Normal", "Often"];
const WORK_ANIM_OPTIONS = [
  { id: 0, label: "Full", sub: "Their animations play the whole time." },
  {
    id: 1,
    label: "Calm",
    sub: "A few seconds of animation, then short bursts now and then. Saves battery.",
  },
  { id: 2, label: "Still", sub: "One still picture for each state." },
];

const SwitchItem = ({ title, sub, checked, onToggle }) => (
  <div className={styles["switch-row"]} onClick={onToggle}>
    <div className={styles["switch-copy"]}>
      <strong>{title}</strong>
      {sub && <span>{sub}</span>}
    </div>
    <ToggleButton
      theme={checked ? "dark" : "light"}
      onClick={onToggle}
      mode={checked}
    />
  </div>
);

const PetsSettingsModal = () => {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isPetsModalOpen);
  const isEnabled = useSelector((state) => state.ui.isBeepEnabled);
  const sessionHidden = useSelector((state) => state.ui.petSessionHidden);
  const petSettings = useSelector((state) => state.ui.petSettings);

  // route: { view: "main" } | { view: "edit", kind } | { view: "editPack", packId }
  const [route, setRoute] = useState({ view: "main" });
  const [stageThinking, setStageThinking] = useState(false);
  const [importError, setImportError] = useState("");
  const stageSimRef = useRef(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const closeModal = () => {
    setRoute({ view: "main" });
    setStageThinking(false);
    dispatch(uiAction.setPetsModalOpen(false));
  };

  const activeKind = petSettings?.kind || "beep";
  const activeLook = getPetLook(petSettings, activeKind);
  const activePack =
    activeKind === "pack"
      ? (petSettings?.picturePets || []).find((p) => p.id === petSettings?.packId)
      : null;
  const activePackLook = activePack
    ? petSettings?.packLooks?.[activePack.id] || {}
    : {};

  const activePower = detectPowerPreset(petSettings);

  const handleImportPicturePet = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 420 * 1024) {
      setImportError("Please pick an image under 400 KB so browser storage stays fast.");
      return;
    }
    setImportError("");
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 22) || "Picture pet";
      const pack = {
        id: `pack_${Date.now()}`,
        name: baseName,
        emoji: "🐾",
        treatEmoji: "🍪",
        dataUrl,
      };
      dispatch(uiAction.addPicturePet(pack));
    };
    reader.readAsDataURL(file);
  };

  const triggerStageAction = (action) => {
    const sim = stageSimRef.current;
    if (!sim) return;
    if (action === "think") {
      const next = sim.toggleThinking();
      setStageThinking(next);
      return;
    }
    sim.remote(action);
  };

  // ========================================================================= PET CUSTOMIZE PAGE
  if (route.view === "edit") {
    const k = route.kind;
    const meta = getPetMeta(k);
    const look = getPetLook(petSettings, k);
    const name = getPetDisplayName(petSettings, k);
    const specialLabel = getPetSpecialLabel(petSettings, k);

    return (
      <div className={styles["pets-backdrop"]} onClick={closeModal}>
        <div
          className={styles["pets-dialog"]}
          role="dialog"
          aria-modal="true"
          aria-label={`Customize ${meta.name}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles["pets-header"]}>
            <div className={styles["header-left"]}>
              <button
                type="button"
                className={styles["back-btn"]}
                onClick={() => {
                  setStageThinking(false);
                  setRoute({ view: "main" });
                }}
                aria-label="Back to Pets"
              >
                <ChevronRightIcon size={16} className={styles["back-arrow"]} />
              </button>
              <div>
                <h3>Customize {meta.name}</h3>
                <p>Try its moves, pick its colors and name</p>
              </div>
            </div>
            <button
              type="button"
              className={styles["close-btn"]}
              onClick={closeModal}
              aria-label="Close"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          <div className={styles["pets-body"]}>
            <div className={styles["stage-card"]}>
              <PetPreviewCanvas
                kind={k}
                palette={look.palette}
                option={look.option}
                nickname={look.nickname}
                zoom={2.05}
                width={260}
                height={200}
                controllerRef={stageSimRef}
              />
            </div>

            <div className={styles["section-head"]}>
              <h4>Try it</h4>
            </div>
            <div className={styles["chips-wrap"]}>
              {[
                { id: "wave", label: "👋 Hi" },
                { id: "tap", label: "👆 Tap" },
                { id: "special", label: `${meta.specialEmoji} ${specialLabel}` },
                { id: "treat", label: `${meta.treatEmoji} Treat` },
                {
                  id: "think",
                  label: stageThinking ? "🤔 Stop thinking" : "🤔 Think",
                  active: stageThinking,
                },
                { id: "celebrate", label: "🎉 Done" },
                { id: "dance", label: "💃 Dance" },
                { id: "spin", label: "🌀 Spin" },
                { id: "nap", label: "😴 Nap" },
                { id: "dizzy", label: "💫 Dizzy" },
                { id: "angry", label: "😤 Angry" },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => triggerStageAction(btn.id)}
                  className={`${styles["chip"]} ${
                    btn.active ? styles["chip-active"] : ""
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <p className={styles["about-text"]}>{meta.about}</p>

            {activeKind === k ? (
              <div className={styles["active-pet-line"]}>
                <CheckIcon size={16} />
                <span>{name} is your pet</span>
              </div>
            ) : (
              <button
                type="button"
                className={styles["primary-use-btn"]}
                onClick={() => dispatch(uiAction.setPetKind(k))}
              >
                Use {name}
              </button>
            )}

            <div className={styles["section-head"]}>
              <h4>Name</h4>
            </div>
            <div>
              <input
                type="text"
                maxLength={24}
                className={styles["nick-input"]}
                value={look.nickname}
                placeholder={meta.name}
                onChange={(e) =>
                  dispatch(
                    uiAction.setPetLook({ kind: k, nickname: e.target.value })
                  )
                }
              />
              <p className={styles["nick-hint"]}>
                Leave empty to call it {meta.name}
              </p>
            </div>

            <div className={styles["section-head"]}>
              <h4>Colors</h4>
            </div>
            <div className={styles["colors-grid"]}>
              {meta.palettes.map((pal, idx) => (
                <button
                  key={pal.name}
                  type="button"
                  onClick={() =>
                    dispatch(uiAction.setPetLook({ kind: k, palette: idx }))
                  }
                  className={`${styles["color-card"]} ${
                    look.palette === idx ? styles["color-card-active"] : ""
                  }`}
                >
                  <PetPreviewCanvas
                    kind={k}
                    palette={idx}
                    option={look.option}
                    zoom={0.68}
                    width={72}
                    height={64}
                    interactive={false}
                    showBubble={false}
                  />
                  <span>{pal.name}</span>
                </button>
              ))}
            </div>

            {meta.optionLabel && Array.isArray(meta.optionValues) && (
              <>
                <div className={styles["section-head"]}>
                  <h4>{meta.optionLabel}</h4>
                </div>
                <div className={styles["chips-wrap"]}>
                  {meta.optionValues.map((val, idx) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        dispatch(uiAction.setPetLook({ kind: k, option: idx }))
                      }
                      className={`${styles["chip"]} ${
                        look.option === idx ? styles["chip-active"] : ""
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              className={styles["restore-btn"]}
              onClick={() => dispatch(uiAction.resetPetLook(k))}
            >
              Reset its look and name
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================= PICTURE PET EDIT PAGE
  if (route.view === "editPack") {
    const pack = (petSettings?.picturePets || []).find(
      (p) => p.id === route.packId
    );
    if (!pack) {
      setRoute({ view: "main" });
      return null;
    }
    const plook = petSettings?.packLooks?.[pack.id] || {};
    const hue = plook.hue ?? 0;
    const sat = plook.sat ?? 1;
    const bright = plook.bright ?? 0;
    const mirror = Boolean(plook.mirror);
    const scale = plook.size ?? 1;

    return (
      <div className={styles["pets-backdrop"]} onClick={closeModal}>
        <div
          className={styles["pets-dialog"]}
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles["pets-header"]}>
            <div className={styles["header-left"]}>
              <button
                type="button"
                className={styles["back-btn"]}
                onClick={() => setRoute({ view: "main" })}
              >
                <ChevronRightIcon size={16} className={styles["back-arrow"]} />
              </button>
              <div>
                <h3>{plook.nickname || pack.name}</h3>
                <p>Picture pet · colors, mirror & size</p>
              </div>
            </div>
            <button
              type="button"
              className={styles["close-btn"]}
              onClick={closeModal}
            >
              <CloseIcon size={16} />
            </button>
          </div>

          <div className={styles["pets-body"]}>
            <div className={styles["stage-card"]}>
              <PetPreviewCanvas
                kind="pack"
                pack={pack}
                packLook={plook}
                zoom={1.9}
                width={240}
                height={190}
                controllerRef={stageSimRef}
              />
            </div>

            {activeKind === "pack" && petSettings?.packId === pack.id ? (
              <div className={styles["active-pet-line"]}>
                <CheckIcon size={16} />
                <span>Active floating pet</span>
              </div>
            ) : (
              <button
                type="button"
                className={styles["primary-use-btn"]}
                onClick={() =>
                  dispatch(
                    uiAction.updatePetSettings({ kind: "pack", packId: pack.id })
                  )
                }
              >
                Use {plook.nickname || pack.name}
              </button>
            )}

            <div>
              <input
                type="text"
                maxLength={24}
                className={styles["nick-input"]}
                value={plook.nickname || ""}
                placeholder={pack.name}
                onChange={(e) =>
                  dispatch(
                    uiAction.updatePicturePetLook({
                      id: pack.id,
                      patch: { nickname: e.target.value },
                    })
                  )
                }
              />
            </div>

            <div className={styles["settings-group"]}>
              <div className={styles["slider-row"]}>
                <div className={styles["slider-top"]}>
                  <span>Hue</span>
                  <span className={styles["slider-val"]}>{Math.round(hue)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={hue}
                  onChange={(e) =>
                    dispatch(
                      uiAction.updatePicturePetLook({
                        id: pack.id,
                        patch: { hue: Number(e.target.value) },
                      })
                    )
                  }
                />
              </div>
              <div className={styles["row-divider"]} />
              <div className={styles["slider-row"]}>
                <div className={styles["slider-top"]}>
                  <span>Saturation</span>
                  <span className={styles["slider-val"]}>{sat.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={sat}
                  onChange={(e) =>
                    dispatch(
                      uiAction.updatePicturePetLook({
                        id: pack.id,
                        patch: { sat: Number(e.target.value) },
                      })
                    )
                  }
                />
              </div>
              <div className={styles["row-divider"]} />
              <div className={styles["slider-row"]}>
                <div className={styles["slider-top"]}>
                  <span>Brightness</span>
                  <span className={styles["slider-val"]}>
                    {bright >= 0 ? "+" : ""}
                    {Math.round(bright * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.5}
                  max={0.5}
                  step={0.05}
                  value={bright}
                  onChange={(e) =>
                    dispatch(
                      uiAction.updatePicturePetLook({
                        id: pack.id,
                        patch: { bright: Number(e.target.value) },
                      })
                    )
                  }
                />
              </div>
              <div className={styles["row-divider"]} />
              <div className={styles["slider-row"]}>
                <div className={styles["slider-top"]}>
                  <span>Picture size</span>
                  <span className={styles["slider-val"]}>{scale.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={scale}
                  onChange={(e) =>
                    dispatch(
                      uiAction.updatePicturePetLook({
                        id: pack.id,
                        patch: { size: Number(e.target.value) },
                      })
                    )
                  }
                />
              </div>
              <div className={styles["row-divider"]} />
              <SwitchItem
                title="Face the other way"
                checked={mirror}
                onToggle={() =>
                  dispatch(
                    uiAction.updatePicturePetLook({
                      id: pack.id,
                      patch: { mirror: !mirror },
                    })
                  )
                }
              />
            </div>

            <button
              type="button"
              className={styles["danger-btn"]}
              onClick={() => {
                dispatch(uiAction.removePicturePet(pack.id));
                setRoute({ view: "main" });
              }}
            >
              Delete picture pet
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================= MAIN PETS SETTINGS SCREEN
  const workAnimObj =
    WORK_ANIM_OPTIONS.find((w) => w.id === petSettings.workAnim) ||
    WORK_ANIM_OPTIONS[1];

  return (
    <div className={styles["pets-backdrop"]} onClick={closeModal}>
      <div
        className={styles["pets-dialog"]}
        role="dialog"
        aria-modal="true"
        aria-label="Pets Settings"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles["pets-header"]}>
          <div className={styles["header-left"]}>
            <div>
              <h3>Pets</h3>
              <p>
                Your floating buddy: pick one, its look, how it behaves and how
                much battery it may use
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles["close-btn"]}
            onClick={closeModal}
            aria-label="Close Pets settings"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className={styles["pets-body"]}>
          {/* On / Off Card with current pet live preview */}
          <div className={styles["hero-card"]}>
            <div
              className={`${styles["hero-preview-halo"]} ${
                !isEnabled ? styles["hero-dimmed"] : ""
              }`}
            >
              <PetPreviewCanvas
                kind={activeKind}
                palette={activeLook.palette}
                option={activeLook.option}
                nickname={activeLook.nickname}
                pack={activePack}
                packLook={activePackLook}
                zoom={0.95}
                width={84}
                height={78}
              />
            </div>
            <div className={styles["hero-copy"]}>
              <h4>Show a floating pet</h4>
              <p>
                Drag, fling, tap, double-tap or long-press it. It reacts while
                the agent works.
              </p>
            </div>
            <ToggleButton
              theme={isEnabled ? "dark" : "light"}
              onClick={() => dispatch(uiAction.toggleBeep())}
              mode={isEnabled}
            />
          </div>

          {sessionHidden && isEnabled && (
            <div className={styles["banner-hidden"]}>
              <span>Hidden from its menu until the app restarts</span>
              <button
                type="button"
                className={styles["banner-btn"]}
                onClick={() => dispatch(uiAction.setPetSessionHidden(false))}
              >
                Show now
              </button>
            </div>
          )}

          {/* Choose your pet (Gallery of 8 Antigem coded pets) */}
          <div className={styles["section-head"]}>
            <h4>Choose your pet</h4>
            <p>
              Tap a pet to say hi, hold it for its signature move. The gear opens
              its colors, name and more.
            </p>
          </div>

          <div className={styles["pet-grid"]}>
            {PET_KINDS.map((p) => {
              const look = getPetLook(petSettings, p.id);
              const selected = activeKind === p.id;
              return (
                <div
                  key={p.id}
                  className={`${styles["pet-card"]} ${
                    selected ? styles["pet-card-active"] : ""
                  }`}
                >
                  {selected && (
                    <span className={styles["card-selected-badge"]} title="In use">
                      <CheckIcon size={12} />
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles["card-gear-btn"]}
                    onClick={() => setRoute({ view: "edit", kind: p.id })}
                    aria-label={`Customize ${p.name}`}
                    title={`Customize ${p.name}`}
                  >
                    <SettingsIcon size={16} />
                  </button>

                  <PetPreviewCanvas
                    kind={p.id}
                    palette={look.palette}
                    option={look.option}
                    nickname={look.nickname}
                    zoom={1.04}
                    width={108}
                    height={92}
                  />

                  <span className={styles["pet-card-name"]}>
                    {look.nickname || p.name}
                  </span>
                  <span className={styles["pet-card-tag"]}>{p.tag}</span>

                  {selected ? (
                    <span className={styles["in-use-label"]}>In use</span>
                  ) : (
                    <button
                      type="button"
                      className={styles["use-btn"]}
                      onClick={() => dispatch(uiAction.setPetKind(p.id))}
                    >
                      Use
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Picture pets */}
          <div className={styles["section-head"]}>
            <h4>Picture pets</h4>
            <p>
              Import a PNG, WebP, GIF or SVG image as your custom floating buddy
              with color filters & mirror controls.
            </p>
          </div>

          {petSettings?.picturePets?.length > 0 && (
            <div className={styles["pet-grid"]}>
              {petSettings.picturePets.map((pack) => {
                const plook = petSettings.packLooks?.[pack.id] || {};
                const selected =
                  activeKind === "pack" && petSettings.packId === pack.id;
                return (
                  <div
                    key={pack.id}
                    className={`${styles["pet-card"]} ${
                      selected ? styles["pet-card-active"] : ""
                    }`}
                  >
                    {selected && (
                      <span className={styles["card-selected-badge"]}>
                        <CheckIcon size={12} />
                      </span>
                    )}
                    <button
                      type="button"
                      className={styles["card-gear-btn"]}
                      onClick={() =>
                        setRoute({ view: "editPack", packId: pack.id })
                      }
                      aria-label={`Customize ${pack.name}`}
                    >
                      <SettingsIcon size={16} />
                    </button>

                    <PetPreviewCanvas
                      kind="pack"
                      pack={pack}
                      packLook={plook}
                      zoom={1.0}
                      width={108}
                      height={92}
                    />
                    <span className={styles["pet-card-name"]}>
                      {plook.nickname || pack.name}
                    </span>
                    <span className={styles["pet-card-tag"]}>Picture pet</span>

                    {selected ? (
                      <span className={styles["in-use-label"]}>In use</span>
                    ) : (
                      <button
                        type="button"
                        className={styles["use-btn"]}
                        onClick={() =>
                          dispatch(
                            uiAction.updatePetSettings({
                              kind: "pack",
                              packId: pack.id,
                            })
                          )
                        }
                      >
                        Use
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleImportPicturePet}
          />
          <div className={styles["pack-actions-row"]}>
            <button
              type="button"
              className={styles["pack-action-card"]}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className={styles["pack-emoji"]}>📦</span>
              <div>
                <strong>Import a picture pet</strong>
                <span>PNG, GIF, WebP or SVG sticker</span>
              </div>
            </button>
            <button
              type="button"
              className={styles["pack-action-card"]}
              onClick={() => setRoute({ view: "edit", kind: activeKind === "pack" ? "gemmy" : activeKind })}
            >
              <span className={styles["pack-emoji"]}>🎨</span>
              <div>
                <strong>Customize {getPetMeta(activeKind === "pack" ? "gemmy" : activeKind).name}</strong>
                <span>Try all 11 reactions & palettes</span>
              </div>
            </button>
          </div>
          {importError && <p className={styles["warn-banner"]}>{importError}</p>}

          {/* Size & look */}
          <div className={styles["section-head"]}>
            <h4>Size & look</h4>
          </div>
          <div className={styles["settings-group"]}>
            <div className={styles["slider-row"]}>
              <div className={styles["slider-top"]}>
                <span>Size</span>
                <span className={styles["slider-val"]}>
                  {(petSettings.size || 1).toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={petSettings.size}
                onChange={(e) =>
                  dispatch(
                    uiAction.updatePetSettings({ size: Number(e.target.value) })
                  )
                }
              />
            </div>
            <div className={styles["row-divider"]} />
            <div className={styles["slider-row"]}>
              <div className={styles["slider-top"]}>
                <span>Opacity</span>
                <span className={styles["slider-val"]}>
                  {Math.round((petSettings.opacity || 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1}
                step={0.05}
                value={petSettings.opacity}
                onChange={(e) =>
                  dispatch(
                    uiAction.updatePetSettings({
                      opacity: Number(e.target.value),
                    })
                  )
                }
              />
            </div>
          </div>

          {/* Behaviour */}
          <div className={styles["section-head"]}>
            <h4>Behaviour</h4>
          </div>
          <div className={styles["settings-group"]}>
            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>Tricks on its own</span>
              <div className={styles["chips-wrap"]}>
                {ACTIVITY_OPTIONS.map((opt, i) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ activity: i }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.activity === i ? styles["chip-active"] : ""
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="Wander around"
              sub="Off: it stays where you put it"
              checked={petSettings.wander}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({ wander: !petSettings.wander })
                )
              }
            />
            <div className={styles["row-divider"]} />
            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>
                Falls asleep when left alone
              </span>
              <div className={styles["chips-wrap"]}>
                {SLEEP_AFTER_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ sleepAfterS: sec }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.sleepAfterS === sec ? styles["chip-active"] : ""
                    }`}
                  >
                    {formatDurationChip(sec)}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="Speech bubbles"
              checked={petSettings.speech}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({ speech: !petSettings.speech })
                )
              }
            />
            {petSettings.speech && (
              <div className={styles["slider-row"]}>
                <div className={styles["slider-top"]}>
                  <span>Bubble time</span>
                  <span className={styles["slider-val"]}>
                    {petSettings.bubbleTime.toFixed(2).replace(/\.00$/, "")}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.25}
                  value={petSettings.bubbleTime}
                  onChange={(e) =>
                    dispatch(
                      uiAction.updatePetSettings({
                        bubbleTime: Number(e.target.value),
                      })
                    )
                  }
                />
              </div>
            )}
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="React to the agent"
              sub="Thinks while the agent works and celebrates when it finishes"
              checked={petSettings.agentReact}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({
                    agentReact: !petSettings.agentReact,
                  })
                )
              }
            />
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="Effects"
              sub="Hearts, sparkles and each pet's own effects (foxfire, snow, bubbles…)"
              checked={petSettings.effects}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({ effects: !petSettings.effects })
                )
              }
            />
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="Vibrate on touch"
              checked={petSettings.haptics}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({ haptics: !petSettings.haptics })
                )
              }
            />
            <div className={styles["row-divider"]} />
            <SwitchItem
              title="Hide while typing"
              sub="Out of the way while typing on mobile or keyboard open"
              checked={petSettings.hideWithKeyboard}
              onToggle={() =>
                dispatch(
                  uiAction.updatePetSettings({
                    hideWithKeyboard: !petSettings.hideWithKeyboard,
                  })
                )
              }
            />
          </div>

          {/* Battery & smoothness */}
          <div className={styles["section-head"]}>
            <h4>Battery & smoothness</h4>
            <p>
              A still pet uses no CPU or GPU at all: drawing slows/pauses until
              it blinks or does a trick.
            </p>
          </div>
          <div className={styles["settings-group"]}>
            <div className={styles["choice-row"]}>
              <div className={styles["chips-wrap"]}>
                {PET_POWER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => dispatch(uiAction.setPetPower(p.id))}
                    className={`${styles["chip"]} ${
                      activePower?.id === p.id ? styles["chip-active"] : ""
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                {!activePower && (
                  <span className={`${styles["chip"]} ${styles["chip-active"]}`}>
                    Custom
                  </span>
                )}
              </div>
            </div>
            <p className={styles["power-sub"]}>
              {activePower
                ? activePower.sub
                : "Your own mix of the values below"}
            </p>

            {petSettings.restAfterS === 0 && (
              <div className={styles["warn-banner"]}>
                Always animated: the pet is drawn up to {petSettings.idleFps}{" "}
                times a second for as long as the app is open.
              </div>
            )}

            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>Goes still after</span>
              <div className={styles["chips-wrap"]}>
                {REST_AFTER_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ restAfterS: sec }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.restAfterS === sec
                        ? styles["chip-active"]
                        : ""
                    }`}
                  >
                    {formatDurationChip(sec)}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>
                Frame rate while floating
              </span>
              <div className={styles["chips-wrap"]}>
                {IDLE_FPS_OPTIONS.map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ idleFps: fps }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.idleFps === fps ? styles["chip-active"] : ""
                    }`}
                  >
                    {fps} fps
                  </button>
                ))}
              </div>
            </div>

            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>
                Frame rate while moving
              </span>
              <div className={styles["chips-wrap"]}>
                {MOVE_FPS_OPTIONS.map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ moveFps: fps }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.moveFps === fps ? styles["chip-active"] : ""
                    }`}
                  >
                    {fps === 0 ? "Screen" : `${fps} fps`}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles["choice-row"]}>
              <span className={styles["choice-title"]}>
                Picture pets while an agent works
              </span>
              <div className={styles["chips-wrap"]}>
                {WORK_ANIM_OPTIONS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      dispatch(uiAction.updatePetSettings({ workAnim: w.id }))
                    }
                    className={`${styles["chip"]} ${
                      petSettings.workAnim === w.id ? styles["chip-active"] : ""
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <p className={styles["power-sub"]}>{workAnimObj.sub}</p>
          </div>

          <button
            type="button"
            className={styles["restore-btn"]}
            onClick={() => dispatch(uiAction.restorePetDefaults())}
          >
            Restore defaults
          </button>
        </div>
      </div>
    </div>
  );
};

export default PetsSettingsModal;

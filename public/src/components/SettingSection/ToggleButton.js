import styles from "./ToggleButton.module.css";

const ToggleButton = (props) => {
  const isOn = props.theme === "dark";
  const buttonMainMode = isOn ? "on-main" : "off-main";
  const buttonRoundMode = isOn ? "on-round" : "off-round";

  const clickHandler = (e) => {
    e.stopPropagation();
    if (props.onClick) {
      props.onClick(e);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      className={`${styles["btn-main"]} ${styles[buttonMainMode]}`}
      onClick={clickHandler}
    >
      <span
        className={`${styles["btn-round"]} ${styles[buttonRoundMode]}`}
      />
    </button>
  );
};

export default ToggleButton;

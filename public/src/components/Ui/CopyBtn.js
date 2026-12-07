import styles from "./CopyBtn.module.css";
import { Fragment, useState } from "react";
import { CheckIcon, CopyIcon } from "./Icons";

const CopyBtn = (props) => {
  const [copied, setCopied] = useState(false);

  const copyHandler = () => {
    let text = props.data;
    const regex = /```([^`]+?)```/g;
    let code = text.match(regex);

    if (code) {
      text = code.reduce((acc, element) => acc + element, "");
    }

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        console.error(err);
      });
  };

  return (
    <Fragment>
      <button
        type="button"
        onClick={copyHandler}
        className={`${styles["copy-icon"]} ${
          copied ? styles["copy-icon-copied"] : ""
        }`}
        aria-label={copied ? "Copied" : "Copy response"}
      >
        {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
    </Fragment>
  );
};

export default CopyBtn;

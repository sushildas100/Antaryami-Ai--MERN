import styles from "./PromptSection.module.css";
import { suggestPrompt } from "../../../asset";
import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { chatAction } from "../../../store/chat";
import { CodeIcon, CompassIcon, IdeaIcon, PenIcon } from "../../Ui/Icons";

const svgIconMap = {
  ideaIcon: IdeaIcon,
  codeIcon: CodeIcon,
  navigateIcon: CompassIcon,
  writeIcon: PenIcon,
};

const PromptSection = () => {
  const dispatch = useDispatch();
  const [randPrompt, setRandPrompt] = useState([]);

  useEffect(() => {
    const getRandomPrompts = (list) => {
      const promptsCopy = [...list];
      promptsCopy.sort(() => Math.random() - 0.5);
      return promptsCopy.slice(0, 4);
    };
    const randomSuggestions = getRandomPrompts(suggestPrompt);
    setRandPrompt(randomSuggestions);
  }, []);

  const promptOnClick = (mainText) => {
    dispatch(chatAction.suggestPromptHandler({ prompt: mainText }));
  };

  const renderIcon = (iconValue) => {
    const SvgIcon = svgIconMap[iconValue];
    if (SvgIcon) {
      return <SvgIcon size={18} />;
    }
    return <img src={iconValue} alt="" />;
  };

  return (
    <div className={styles["prompt-main"]}>
      {randPrompt.map((p) => (
        <button
          type="button"
          className={styles["prompt"]}
          key={p.id}
          onClick={() => promptOnClick(p.long)}
        >
          <p>{p.sort}</p>
          <div className={styles["icon"]}>{renderIcon(p.icon)}</div>
        </button>
      ))}
    </div>
  );
};

export default PromptSection;

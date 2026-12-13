import { ReactNode } from "react";
import Changelog from "./Changelog";

const Faq = () => {
  return (
    <div className="mb-8 max-w-200 max-h-[70vh] overflow-auto border-b-2 border-black dark:border-gray-500">
      <Question>Is this site legal to use for challenge bombs?</Question>
      <Answer>
        <span>
          This site was specifically made with{" "}
          <a
            href="https://bombs.samfun.dev/rules"
            target="blank"
            className="underline"
          >
            challenge bomb rules
          </a>{" "}
          in mind.
        </span>
        <p>
          It has also been checked by repo maintainers and confirmed to be
          legal.
        </p>
      </Answer>
      <Question>
        Why the name K<span className="underline">Ty</span>NE?
      </Question>
      <Answer>
        It's a mix of the acronym KTaNE (Keep Talking and Nobody Explodes) and
        the name of the original developer ("Ty").
      </Answer>
      <Question>How do I use alternate manuals?</Question>
      <Answer>
        When searching for a new manual to open click the arrow icon next to the
        mod name.
      </Answer>
      <Question>How do I change the default manual?</Question>
      <Answer>
        Open an alternate manual (see the previous question): the manual you pick
        becomes your default for that module (shown in green). This is the same
        as your preferred manual on the repository, so changing it in one place
        changes it in the other.
      </Answer>
      <Question>Which manual opens if I haven't picked a default?</Question>
      <Answer>
        The repository's default manual for that module. If you've picked a
        manual language in Settings, a manual in that language opens instead.
      </Answer>
      <Question>
        Something isn't working correctly! How can I let you know it needs
        fixed?
      </Question>
      <Answer>You can submit an issue on <a href="https://github.com/samfundev/KTyNE2" target="blank" className="underline">GitHub</a>.</Answer>
      <Changelog />
    </div>
  );
};

const Question = ({ children }: { children: ReactNode }) => {
  return (
    <p>
      <b>Question:</b> {children}
    </p>
  );
};

const Answer = ({ children }: { children: ReactNode }) => {
  return (
    <p className="mb-4">
      <b>Answer:</b> {children}
    </p>
  );
};

export default Faq;

import { ReactNode, useEffect } from "react";

const CustomDialog = ({
  open,
  onClose,
  children,
  closeOnEscape = true,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  closeOnEscape?: boolean;
}) => {
  useEffect(() => {
    if (!closeOnEscape || !open) return;
    const escapePress = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", escapePress);

    return () => {
      window.removeEventListener("keydown", escapePress);
    };
  }, [closeOnEscape, onClose, open]);

  return (
    open && (
      <div
        className="fixed left-0 top-0 z-1 w-full h-full overflow-y-auto bg-black/50"
        onMouseDown={onClose}
      >
        <div
          className={`bg-white dark:bg-(--color-dark-surface) dark:text-gray-200 dark:border-gray-500 p-8 my-8 mx-auto border-2 rounded-2xl w-max box-border`}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>
    )
  );
};

export const CustomDialogButton = ({
  children,
  onClick,
  type = "button",
  className,
}: {
  children: string | ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset" | undefined;
  className?: string;
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`${className} border-2 border-black dark:border-gray-400 w-full cursor-pointer p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700`}
    >
      {children}
    </button>
  );
};

export const CustomDialogTitle = ({
  children,
}: {
  children: string | ReactNode;
}) => {
  return <div className="text-3xl text-center mb-8">{children}</div>;
};

export default CustomDialog;

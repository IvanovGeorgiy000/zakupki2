import { type AnchorHTMLAttributes, type ReactNode } from "react";
import { navigate } from "./navigation";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to: string;
  children: ReactNode;
};

export function Link({ to, children, target, onClick, ...rest }: LinkProps) {
  return (
    <a
      href={to}
      target={target}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (target && target !== "_self") return;
        if (event.button !== 0) return;
        if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;

        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

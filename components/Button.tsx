import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const sizeStyles: Record<Size, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-sm gap-2.5",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", size = "md", loading = false, disabled, className = "", children, ...props },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const baseClass = [
      "inline-flex items-center justify-center font-semibold transition-all duration-150 select-none",
      "rounded-[var(--radius-full)]",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
      sizeStyles[size],
    ].join(" ");

    if (variant === "primary") {
      return (
        <button
          ref={ref}
          disabled={isDisabled}
          className={`${baseClass} ${isDisabled ? "" : "gradient-fill"} ${className}`}
          style={{
            color: "#fff",
            cursor: isDisabled ? "not-allowed" : "pointer",
            background: isDisabled ? "var(--border-strong)" : undefined,
            boxShadow: isDisabled ? "none" : "0 4px 14px rgba(5,150,105,0.35)",
            transform: "translateY(0)",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            if (!isDisabled) {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 20px rgba(5,150,105,0.45)";
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
            }
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow = isDisabled ? "none" : "0 4px 14px rgba(5,150,105,0.35)";
            (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
          }}
          onMouseDown={(e) => {
            if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98) translateY(0)";
          }}
          onMouseUp={(e) => {
            if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
          }}
          {...props}
        >
          {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {children}
        </button>
      );
    }

    const variantStyles: Record<Exclude<Variant, "primary">, React.CSSProperties> = {
      secondary: {
        backgroundColor: "var(--bg-elevated)",
        color: "var(--text)",
        border: "1.5px solid var(--border)",
        boxShadow: "var(--shadow-sm)",
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.5 : 1,
      },
      ghost: {
        backgroundColor: "transparent",
        color: "var(--text-muted)",
        border: "1.5px solid transparent",
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.5 : 1,
      },
      danger: {
        backgroundColor: "var(--danger)",
        color: "#fff",
        boxShadow: "var(--shadow-sm)",
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.5 : 1,
      },
    };

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`${baseClass} hover:opacity-85 active:scale-[0.98] ${className}`}
        style={variantStyles[variant as Exclude<Variant, "primary">]}
        {...props}
      >
        {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export default Button;

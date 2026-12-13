interface IndianOrnamentProps {
  className?: string;
}

/**
 * Subtle fine-line Indian lotus & hairline motif in champagne gold.
 * Used sparingly to introduce heritage warmth without visual clutter.
 */
export function IndianOrnament({ className = '' }: IndianOrnamentProps) {
  return (
    <div
      className={`flex items-center justify-center gap-4 text-[#C6A56B] select-none ${className}`}
      aria-hidden="true"
    >
      <span className="h-px w-12 sm:w-20 bg-[#C6A56B]/45" />
      <svg
        width="26"
        height="16"
        viewBox="0 0 26 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="opacity-85 shrink-0"
      >
        <path
          d="M13 1.5C14.8 4.8 15.2 8.2 13 13C10.8 8.2 11.2 4.8 13 1.5Z"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 13C10.2 10.6 7.8 8.1 7.2 4.8C9.8 5.6 11.8 8.5 13 13Z"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 13C15.8 10.6 18.2 8.1 18.8 4.8C16.2 5.6 14.2 8.5 13 13Z"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M2.5 9.8C5.4 8.7 8.8 10.2 13 13C17.2 10.2 20.6 8.7 23.5 9.8"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeLinecap="round"
        />
      </svg>
      <span className="h-px w-12 sm:w-20 bg-[#C6A56B]/45" />
    </div>
  );
}

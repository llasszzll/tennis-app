import type { SVGProps } from "react";

export function TennisBall(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 1 0 20 14.5 14.5 0 0 1 0-20z" />
      <path d="M2 12h20" />
      <path d="M5.5 5.5A10.5 10.5 0 0 0 8 12a10.5 10.5 0 0 0-2.5 6.5" />
      <path d="M18.5 5.5A10.5 10.5 0 0 1 16 12a10.5 10.5 0 0 1 2.5 6.5" />
    </svg>
  );
}

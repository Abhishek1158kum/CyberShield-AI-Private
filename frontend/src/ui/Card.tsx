import * as React from "react";
// shadcn/ui adapted to the dashboard stylesheet

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div data-slot="card" data-size={size} className={className} {...props} />
  );
}

export { Card };

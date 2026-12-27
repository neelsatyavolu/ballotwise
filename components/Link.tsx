import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * next/link without preloading. These pages are rendered on the server for each request, so preloading every link
 * in view made one page view (mostly crawlers') render a dozen pages nobody opened.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}

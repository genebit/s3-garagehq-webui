import type { LucideIcon } from "lucide-react";
import React, {
  createContext,
  memo,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

/** A page's own menu, shown in place of the main menu in the sidebar (like
 * a bucket's Overview / Permissions / Browse). Items link to `?<param>=name`. */
export type PageNav = {
  /** The menu the back row returns to, e.g. "Buckets". */
  parent: string;
  /** Name of this menu, e.g. the bucket's name. */
  title: string;
  /** Query parameter selecting the item; the first item is the default. */
  param: string;
  /** `danger` items (irreversible actions) come last, in the error color. */
  items: { name: string; title: string; icon?: LucideIcon; danger?: boolean }[];
};

type PageContextValues = {
  title: string | null;
  prev: string | null;
  actions: React.ReactNode | null;
  nav: PageNav | null;
};

export const PageContext = createContext<
  | (PageContextValues & {
      setValue: (values: Partial<PageContextValues>) => void;
    })
  | null
>(null);

const initialValues: PageContextValues = {
  title: null,
  prev: null,
  actions: null,
  nav: null,
};

export const PageContextProvider = ({ children }: PropsWithChildren) => {
  const [values, setValues] = useState<PageContextValues>(initialValues);

  const setValue = useCallback((value: Partial<PageContextValues>) => {
    setValues((prev) => ({ ...prev, ...value }));
  }, []);

  return (
    <PageContext.Provider children={children} value={{ ...values, setValue }} />
  );
};

type PageProps = Partial<PageContextValues>;

const Page = memo((props: PageProps) => {
  const context = useContext(PageContext);
  if (!context) {
    throw new Error("Page component must be used within a PageContextProvider");
  }

  useEffect(() => {
    context.setValue(props);

    return () => {
      context.setValue(initialValues);
    };
  }, [props, context.setValue]);

  return null;
});

export default Page;

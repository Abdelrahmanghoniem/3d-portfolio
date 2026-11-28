import { createContext, useContext } from "react";

// The skill a visitor clicked; Experience, Skills and Projects all highlight it.
export const FocusContext = createContext({ focus: null, setFocus: () => {} });

export const useFocus = () => useContext(FocusContext);

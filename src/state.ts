import { createContext, useContext } from "react";
import type { Data } from "./model";
import type { Dispatch, SetStateAction } from "react";
export const Store = createContext<{
  data: Data;
  set: Dispatch<SetStateAction<Data>>;
}>(null!);
export const useStore = () => useContext(Store);

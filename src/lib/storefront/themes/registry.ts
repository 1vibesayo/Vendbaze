
import type { StorefrontTheme } from "../types";
import DefaultTheme from "./default/index";
import DefaultProductPage from "./default/product-page";

const themes: Record<string, StorefrontTheme> = {
  default: {
    HomePage: DefaultTheme,
    ProductPage: DefaultProductPage,
  },
};

export function getStorefrontTheme(themeId: string): StorefrontTheme {
  return themes[themeId] ?? themes.default;
}

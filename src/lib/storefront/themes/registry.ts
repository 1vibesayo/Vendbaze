
import type { StorefrontTheme } from "../types";
import DefaultTheme from "./default/index";
import DefaultProductPage from "./default/product-page";
import EditorialTheme from "./editorial";

const themes: Record<string, StorefrontTheme> = {
  default: {
    HomePage: DefaultTheme,
    ProductPage: DefaultProductPage,
  },
  editorial: {
    HomePage: EditorialTheme,
    ProductPage: DefaultProductPage,
  },
};

export function getStorefrontTheme(themeId: string): StorefrontTheme {
  return themes[themeId] ?? themes.default;
}

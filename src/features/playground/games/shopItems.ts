// Things for sale in 小小商店 (prices 1–59 元, ordered by price).
export interface ShopItem {
  name: string;
  price: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { name: '一枝鉛筆', price: 8 },
  { name: '一張貼紙', price: 15 },
  { name: '一本筆記本', price: 27 },
  { name: '一條跳繩', price: 36 },
  { name: '一顆皮球', price: 43 },
  { name: '一盒蠟筆', price: 52 },
];

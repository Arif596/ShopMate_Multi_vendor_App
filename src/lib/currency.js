// PKR formatter: 5899 -> "Rs 5,899"
export const formatPKR = (n) =>
  `Rs ${Math.round(Number(n || 0)).toLocaleString("en-PK")}`;

// Same totals as Payment.jsx (18% tax, shipping Rs 2 below Rs 50)
export const cartTotals = (subtotal) => {
  const tax = Math.round(subtotal * 0.18);
  const shipping = subtotal >= 50 ? 0 : 2;
  return { subtotal, tax, shipping, total: Math.round(subtotal + tax + shipping) };
};
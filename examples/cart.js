// Practice exercise. What happens when quantity is zero?
export function total(unitPrice, quantity) {
  return unitPrice * (quantity || 1);
}

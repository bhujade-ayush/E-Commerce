
export function inr(amount) {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

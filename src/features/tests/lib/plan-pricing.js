function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function gstFactor(gstPercent) {
  return 1 + Math.max(0, toNumber(gstPercent)) / 100
}

function exclusiveFromInclusive(amount, gstPercent) {
  const gst = Math.max(0, toNumber(gstPercent))
  if (gst <= 0) return roundMoney(amount)
  return roundMoney(toNumber(amount) / gstFactor(gst))
}

function feeIsInclusive(convenienceFeeIncludesGst, gstPercent, feeType) {
  return Boolean(convenienceFeeIncludesGst) && toNumber(gstPercent) > 0 && feeType !== 'none'
}

export function computePlanPricingFromTotal({
  totalAmount,
  gstPercent,
  convenienceFeeType,
  convenienceFeeValue,
  convenienceFeeIncludesGst = false,
}) {
  const total = roundMoney(toNumber(totalAmount))
  const gst = Math.max(0, toNumber(gstPercent))
  const feeType = convenienceFeeType === 'fixed' || convenienceFeeType === 'percent' ? convenienceFeeType : 'none'
  const feeValue = feeType === 'none' ? 0 : Math.max(0, toNumber(convenienceFeeValue))
  const includesGst = feeIsInclusive(convenienceFeeIncludesGst, gst, feeType)

  let productAmount = 0
  let convenienceFeeAmount = 0
  let convenienceFeeChargedAmount = 0

  if (includesGst) {
    if (feeType === 'fixed') {
      convenienceFeeChargedAmount = roundMoney(feeValue)
      productAmount = exclusiveFromInclusive(total - convenienceFeeChargedAmount, gst)
    } else if (feeType === 'percent') {
      productAmount = roundMoney(total / (gstFactor(gst) + feeValue / 100))
      convenienceFeeChargedAmount = roundMoney((productAmount * feeValue) / 100)
    }
    convenienceFeeAmount = exclusiveFromInclusive(convenienceFeeChargedAmount, gst)
  } else {
    const taxableAmount = gst > 0 ? roundMoney(total / gstFactor(gst)) : total
    productAmount = taxableAmount
    if (feeType === 'fixed') {
      convenienceFeeAmount = roundMoney(feeValue)
      productAmount = roundMoney(taxableAmount - convenienceFeeAmount)
    } else if (feeType === 'percent') {
      productAmount = roundMoney(taxableAmount / (1 + feeValue / 100))
      convenienceFeeAmount = roundMoney(taxableAmount - productAmount)
    }
    convenienceFeeChargedAmount = convenienceFeeAmount
  }

  const taxableAmount = roundMoney(productAmount + convenienceFeeAmount)
  const gstAmount = roundMoney(total - taxableAmount)

  return {
    productAmount,
    convenienceFeeType: feeType,
    convenienceFeeValue: feeValue,
    convenienceFeeIncludesGst: includesGst,
    convenienceFeeAmount,
    convenienceFeeChargedAmount,
    gstPercent: gst,
    gstAmount,
    taxableAmount,
    totalAmount: total,
  }
}

export function computePlanPricingFromProduct({
  productAmount,
  gstPercent,
  convenienceFeeType,
  convenienceFeeValue,
  convenienceFeeIncludesGst = false,
}) {
  const product = roundMoney(toNumber(productAmount))
  const gst = Math.max(0, toNumber(gstPercent))
  const feeType = convenienceFeeType === 'fixed' || convenienceFeeType === 'percent' ? convenienceFeeType : 'none'
  const feeValue = feeType === 'none' ? 0 : Math.max(0, toNumber(convenienceFeeValue))
  const includesGst = feeIsInclusive(convenienceFeeIncludesGst, gst, feeType)

  let convenienceFeeChargedAmount = 0
  if (feeType === 'fixed') convenienceFeeChargedAmount = roundMoney(feeValue)
  if (feeType === 'percent') convenienceFeeChargedAmount = roundMoney((product * feeValue) / 100)

  const convenienceFeeAmount = includesGst
    ? exclusiveFromInclusive(convenienceFeeChargedAmount, gst)
    : convenienceFeeChargedAmount
  const taxableAmount = roundMoney(product + convenienceFeeAmount)
  const productWithGst = gst > 0 ? roundMoney(product * gstFactor(gst)) : product
  const totalAmount = includesGst
    ? roundMoney(productWithGst + convenienceFeeChargedAmount)
    : roundMoney(taxableAmount + roundMoney((taxableAmount * gst) / 100))
  const gstAmount = roundMoney(totalAmount - taxableAmount)

  return {
    productAmount: product,
    convenienceFeeType: feeType,
    convenienceFeeValue: feeValue,
    convenienceFeeIncludesGst: includesGst,
    convenienceFeeAmount,
    convenienceFeeChargedAmount: includesGst ? convenienceFeeChargedAmount : convenienceFeeAmount,
    gstPercent: gst,
    gstAmount,
    taxableAmount,
    totalAmount,
  }
}

export function formatPlanMoney(amount, currency = 'INR') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(n)
  } catch {
    return `${n.toFixed(2)} ${currency}`
  }
}

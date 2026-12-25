import {
  DealFilterType,
  FilterState,
  MerchantOffer,
  PartnerDeal,
  Product,
  ShortlistTotals,
} from '../types';

export function getLowestMerchantOffer(product: Product): MerchantOffer {
  if (!product.offers.length) {
    throw new Error(`Product "${product.id}" has no merchant offers.`);
  }
  return product.offers.reduce((lowest, offer) => {
    if (offer.inStock && !lowest.inStock) return offer;
    if (!offer.inStock && lowest.inStock) return lowest;
    return offer.price < lowest.price ? offer : lowest;
  }, product.offers[0]);
}

export function calculateSavings(price: number, originalPrice: number): number {
  if (originalPrice <= price) return 0;
  return Number((originalPrice - price).toFixed(2));
}

export function calculateSavingsPercent(price: number, originalPrice: number): number {
  if (originalPrice <= 0 || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function filterAndSortProducts(products: Product[], filter: FilterState): Product[] {
  const normalizedQuery = filter.query.trim().toLowerCase();

  const matched = products.filter((product) => {
    const categoryMatches = filter.category === 'All' || product.category === filter.category;
    if (!categoryMatches) return false;
    if (!normalizedQuery) return true;

    const haystack = [
      product.name,
      product.brand,
      product.category,
      product.tagline,
      product.bestFor,
      product.keySpec,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  const sorted = [...matched];
  switch (filter.sortBy) {
    case 'price-asc':
      sorted.sort(
        (a, b) => getLowestMerchantOffer(a).price - getLowestMerchantOffer(b).price
      );
      break;
    case 'savings-desc':
      sorted.sort((a, b) => {
        const offerA = getLowestMerchantOffer(a);
        const offerB = getLowestMerchantOffer(b);
        return (
          calculateSavings(offerB.price, offerB.originalPrice) -
          calculateSavings(offerA.price, offerA.originalPrice)
        );
      });
      break;
    case 'rating-desc':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
      break;
  }

  return sorted;
}

export function filterDeals(deals: PartnerDeal[], filterType: DealFilterType): PartnerDeal[] {
  if (filterType === 'all') return deals;
  return deals.filter((deal) => deal.discountType === filterType);
}

export function calculateShortlistTotals(savedProducts: Product[]): ShortlistTotals {
  if (!savedProducts.length) {
    return {
      count: 0,
      totalCurrentPrice: 0,
      totalOriginalPrice: 0,
      totalSavings: 0,
      averageSavingsPercent: 0,
    };
  }

  let totalCurrentPrice = 0;
  let totalOriginalPrice = 0;

  for (const product of savedProducts) {
    const offer = getLowestMerchantOffer(product);
    totalCurrentPrice += offer.price;
    totalOriginalPrice += Math.max(offer.originalPrice, offer.price);
  }

  const totalSavings = calculateSavings(totalCurrentPrice, totalOriginalPrice);
  const averageSavingsPercent = calculateSavingsPercent(totalCurrentPrice, totalOriginalPrice);

  return {
    count: savedProducts.length,
    totalCurrentPrice: Number(totalCurrentPrice.toFixed(2)),
    totalOriginalPrice: Number(totalOriginalPrice.toFixed(2)),
    totalSavings,
    averageSavingsPercent,
  };
}

export function validateNewsletterEmail(rawEmail: string): { valid: boolean; error: string } {
  const email = rawEmail.trim();
  if (!email) {
    return { valid: false, error: 'Please enter an email address.' };
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(email)) {
    return { valid: false, error: 'Please enter a valid email address (for example, name@domain.com).' };
  }
  return { valid: true, error: '' };
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

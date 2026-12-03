import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { getProductPath } from "@/lib/product-route";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { getHomeReviews } from "@/lib/db/reviews";
import type { HomeReview } from "@/lib/reviews";
import HomeReviewForm from "@/components/HomeReviewForm";
import HomeReviewsCarousel from "@/components/HomeReviewsCarousel";
import ReviewAvatar from "@/components/ReviewAvatar";

export default async function HomeReviewsSection({ products }: { products: { id: string; name: string; inspiration: string; image: string }[] }) {
  let reviewCards: HomeReview[] = [];
  try {
    reviewCards = await getHomeReviews();
  } catch (error) {
    console.error("Unable to load home page reviews:", error);
  }

  if (reviewCards.length === 0 && products.length === 0) return null;

  return (
    <section id="reviews" className="scroll-mt-24 overflow-hidden py-6 md:py-24">
      <div className="container-luxury">
        <div className="mx-auto mb-4 max-w-3xl text-center md:mb-12">
          <p className="text-caption text-muted-foreground">Customer Love</p>
          <h2 className="mt-2 font-serif text-[28px] md:mt-4 md:text-5xl font-light tracking-wide">
            What Our Buyers Say
          </h2>
          <div className="mx-auto mt-6 hidden h-px w-16 bg-border md:block" />
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground md:mt-6 md:text-base">
            Real experiences from the HUME community.
          </p>
        </div>

        <HomeReviewForm products={products} />

        {reviewCards.length > 0 && <HomeReviewsCarousel count={reviewCards.length} duplicates={reviewCards.map(review => <HomeReviewCard key={review.id} review={review} duplicate />)}>
          {reviewCards.map(review => <HomeReviewCard key={review.id} review={review} />)}
        </HomeReviewsCarousel>}

      </div>
    </section>
  );
}

function HomeReviewCard({ review, duplicate = false }: { review: HomeReview; duplicate?: boolean }) {
  const photos = review.images?.filter(photo => photo.trim()) || [];
  const productPath = review.productId && review.productName ? getProductPath({
    id: review.productId,
    name: review.productName,
    inspiration: review.inspiration || "",
    inspirationBrand: review.inspirationBrand || "",
  }) : null;
  const descriptionClass = "line-clamp-4 text-[13px] font-light leading-5 text-foreground/80 md:line-clamp-5 md:text-sm md:leading-relaxed";
  return (
    <article
      className="flex h-[280px] w-[min(78vw,290px)] shrink-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-white to-secondary/20 p-4 md:h-[306px] md:w-auto md:rounded-[24px] md:p-6"
    >
      <div className="mb-3 flex items-center gap-3">
        <ReviewAvatar author={review.author} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-foreground md:text-sm">{review.author}</p>
          <div className="flex items-center gap-1 text-primary" role="img" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={`${review.id}-star-${index}`}
                size={14}
                className={index < review.rating ? "fill-primary text-primary" : "text-border"}
              />
            ))}
          </div>
        </div>
      </div>
      {productPath ? <Link
        href={`${productPath}#reviews`}
        tabIndex={duplicate ? -1 : undefined}
        aria-label={`Read ${review.author}'s full review of ${review.productName}`}
        className={`${descriptionClass} outline-offset-4 hover:text-foreground`}
      >
        &ldquo;{review.content}&rdquo;
      </Link> : <p className={descriptionClass}>&ldquo;{review.content}&rdquo;</p>}
      {photos.length > 0 && <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto" data-review-photos>
        {photos.map((photo, index) => <a key={`${photo}-${index}`} href={photo} target="_blank" rel="noreferrer" tabIndex={duplicate ? -1 : undefined} aria-label={`View ${review.author}'s review photo ${index + 1}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
          <Image src={withCloudinaryTransforms(photo, { width: 300 })} alt={`Customer photo ${index + 1}`} fill sizes="64px" unoptimized className="object-cover" />
        </a>)}
      </div>}
    </article>
  );
}

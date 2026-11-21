import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { getProductPath } from "@/lib/product-route";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { getHomeReviews } from "@/lib/db/reviews";
import type { HomeReview } from "@/lib/reviews";
import HomeReviewForm from "@/components/HomeReviewForm";
import HomeReviewsCarousel from "@/components/HomeReviewsCarousel";

export default async function HomeReviewsSection({ products }: { products: { id: string; name: string }[] }) {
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
  const photo = review.avatarUrl || review.images?.[0];
  const productPath = review.productId && review.productName ? getProductPath({
    id: review.productId,
    name: review.productName,
    inspiration: review.inspiration || "",
    inspirationBrand: review.inspirationBrand || "",
  }) : null;
  const descriptionClass = "line-clamp-5 text-[13px] font-light leading-5 text-foreground/80 md:line-clamp-none md:text-sm md:leading-relaxed";
  return (
    <article
      className="flex h-[216px] w-[min(78vw,290px)] shrink-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-white to-secondary/20 p-5 md:h-full md:min-h-[216px] md:w-auto md:rounded-[24px] md:p-6"
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eee9df] font-serif text-lg text-[#766347]">
          {photo ? <Image src={withCloudinaryTransforms(photo, { width: 120 })} alt={`${review.author}'s review photo`} fill sizes="44px" unoptimized className="object-cover" /> : review.author.charAt(0)}
        </div>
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
    </article>
  );
}

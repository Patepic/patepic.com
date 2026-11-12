/**
 * An IGDB image by id at one of IGDB's named sizes. The screenshot_* sizes come back cropped to 16:9, so wide art
 * that has to show whole uses 720p, 1080p or (for thumbnails) logo_med, which shrink it to fit instead.
 */
export const igdbImage = (id, size) => (id ? `https://images.igdb.com/igdb/image/upload/t_${size}/${id}.jpg` : null);

/** The portrait box art cards and small thumbnails use. */
export const cardArt = (review, size = "cover_big_2x") => igdbImage(review?.card_image, size);

/** The wide art on the review page and blog posts, falling back to the box art when none was picked. */
export const heroArt = (review, size = "720p") => igdbImage(review?.hero_image, size) || cardArt(review);

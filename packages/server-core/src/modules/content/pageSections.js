import { isObjectId } from '../../common/validators.js';
import { Media, MEDIA_SELECT } from '../media/media.model.js';

/** Visible sections with their image ids replaced by media records, as the site renders them. */
export async function resolveSections(sections = []) {
  const visible = sections.filter((section) => section.visible);
  const ids = visible.map(({ data }) => data?.image).filter(isObjectId);
  const media = await Media.find({ _id: { $in: ids } })
    .select(MEDIA_SELECT)
    .lean();
  return visible.map((section) =>
    section.data?.image
      ? {
          ...section,
          data: {
            ...section.data,
            image: media.find(({ _id }) => String(_id) === section.data.image) ?? null,
          },
        }
      : section,
  );
}

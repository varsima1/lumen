import { useSuspenseQuery } from '@tanstack/react-query';
import { postsQuery } from '../../../services/queries.js';
import { PostLead, PostRow } from '../PostLead.jsx';
import { Section } from './Section.jsx';

/** One leading article with its photograph, the others as text rows beside it. */
export function PostsSection({ data }) {
  const { data: result } = useSuspenseQuery(postsQuery({ limit: data.limit ?? 3 }));
  const [lead, ...rest] = result.data;
  if (!lead) return null;
  return (
    <Section data={data}>
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <div className={rest.length ? 'lg:col-span-7' : 'lg:col-span-9'}>
          <PostLead post={lead} />
        </div>
        {rest.length > 0 && (
          <div className="border-b border-border lg:col-span-5 lg:self-start lg:pl-6">
            {rest.map((post) => (
              <PostRow key={post._id} post={post} />
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}

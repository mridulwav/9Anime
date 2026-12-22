import { useState, useEffect } from "react";
import {
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { Plus, MessagesSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useApi, post, request } from "../services/ApiClient";
import { getAnonymousUser } from "../services/anonymousUser";
import type { Tag, Post } from "../types/community";
import { State, Loading, Modal } from "../components/shared/Elements";
import Seo from "../components/shared/Seo";

function Composer({ tags, close }: { tags: Tag[]; close: () => void }) {
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: (form: FormData) => {
      const user = getAnonymousUser();
      return post<Post>("community", {
        user_id: user.id,
        username: user.username,
        title: form.get("title"),
        description: form.get("description"),
        tag_id: Number(form.get("tag")),
      });
    },
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["threads"] });
      close();
    },
  });
  return (
    <Modal label="New thread" onClose={close}>
      <h2>New thread</h2>
      <p className="muted">
        Posts are public. Keep spoilers out of your title.
      </p>
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate(new FormData(e.currentTarget));
        }}
      >
        <label>
          Topic
          <select name="tag" required>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input
            name="title"
            required
            minLength={3}
            maxLength={120}
            placeholder="What’s on your mind?"
          />
        </label>
        <label>
          Message
          <textarea
            name="description"
            required
            minLength={5}
            maxLength={4000}
            rows={6}
          />
        </label>
        {create.isError && <p role="alert">{create.error.message}</p>}
        <button className="primary" disabled={create.isPending}>
          {create.isPending ? "Posting…" : "Post thread"}
        </button>
      </form>
    </Modal>
  );
}

export default function Community() {
  const tags = useApi<Tag[]>("community/tags");
  const [topic, setTopic] = useState(0);
  const [order, sort] = useState("newest");
  const [open, toggle] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((i) => i + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const query = useInfiniteQuery({
    queryKey: ["threads", topic, order],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      request<Post[]>(
        "community?limit=20&offset=" +
          pageParam +
          "&order=" +
          order +
          (topic ? "&tag=" + topic : ""),
        { signal },
      ),
    getNextPageParam: (last, _, offset) =>
      last.length === 20 ? offset + 20 : undefined,
  });
  const threads = query.data?.pages.flat();
  return (
    <div className="wrap page">
      <Seo
        name="Anime community and discussions"
        description="Share anime recommendations, questions and thoughts about recent episodes with the 9Anime community."
      />
      <p className="eyebrow">Fan discussions</p>
      <div className="between">
        <h1>Community</h1>
        {!!tags.data?.length && (
          <button className="primary" onClick={() => toggle(true)}>
            <Plus size={19} />
            New thread
          </button>
        )}
      </div>
      <div className="split">
        <section>
          <div className="tabs">
            {["newest", "oldest"].map((t) => (
              <button
                key={t}
                aria-pressed={order === t}
                onClick={() => sort(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {query.isPending ? (
            <Loading />
          ) : threads?.length ? (
            threads.map((t) => (
              <article className="thread" key={t.id}>
                <div className="byline">
                  <span>{t.community_tags?.name || "Discussion"}</span>
                  <b>{t.username || "Guest"}</b>
                  {Number.isFinite(Date.parse(t.created_at)) && (
                    <time dateTime={t.created_at}>
                      {formatDistanceToNow(new Date(t.created_at), {
                        addSuffix: true,
                      })}
                    </time>
                  )}
                </div>
                <h2>{t.title}</h2>
                <p>{t.description}</p>
              </article>
            ))
          ) : query.isError ? (
            <State message="Couldn’t load discussions." retry={query.refetch} />
          ) : (
            <State message="No discussions here yet. Start with a recommendation." />
          )}
          {query.hasNextPage && (
            <button
              className="secondary more"
              disabled={query.isFetchingNextPage}
              onClick={() => query.fetchNextPage()}
            >
              {query.isFetchNextPageError ? "Retry" : "Load more"}
            </button>
          )}
        </section>
        <aside className="panel">
          <h2>
            <MessagesSquare /> Topics
          </h2>
          <p>
            Share what you’re watching. Be kind and flag spoilers before
            discussing endings.
          </p>
          {tags.isPending ? (
            <Loading />
          ) : tags.data?.length ? (
            <div className="chips">
              {[{ id: 0, name: "All topics" }, ...tags.data].map((t) => (
                <button
                  className="chip"
                  key={t.id}
                  aria-pressed={topic === t.id}
                  onClick={() => setTopic(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          ) : (
            <State
              message="Posting is unavailable until topics are set up."
              retry={tags.refetch}
            />
          )}
        </aside>
      </div>
      {open && (
        <Composer
          tags={tags.data || []}
          close={() => {
            toggle(false);
            setTopic(0);
            sort("newest");
          }}
        />
      )}
    </div>
  );
}

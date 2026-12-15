import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
import type { ChallengeDifficulty, ChallengeFilter } from "../types/challenge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import ChallengeRow from "./ChallengeRow";
import { useState, useRef, useEffect, useId, useMemo } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { listProblems, type ProblemPage, type ProblemSort } from "../lib/problemApi";
import { challengeDifficulties } from "../lib/difficulty";

const challengeFilters: ChallengeFilter[] = [
  "All",
  "Algorithms",
  "Data Structures",
  "Math",
  "Dynamic Programming",
  "Graph Theory",
  "Sorting",
  "Searching",
  "Greedy",
  "Backtracking",
  "Recursion",
];

const SEARCH_DEBOUNCE_MS = 500;

export default function ChallengeTable() {
  const titleId = useId();
  const resultsId = useId();
  const [selectedTag, setFilter] = useState<ChallengeFilter>("All");
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty>();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ProblemSort | null>(null);
  const searchPending = searchInput.trim() !== search;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  function toggleSort(by: ProblemSort["by"]) {
    setSort((current) => ({
      by,
      order: current?.by === by
        ? current.order === "asc" ? "desc" : "asc"
        : by === "solveRate" || by === "status" ? "desc" : "asc",
    }));
  }

  return (
    <Card as="section" aria-labelledby={titleId} variant="gradient" >
      <h2
        id={titleId}
        className="mb-4 text-lg font-semibold uppercase tracking-ui text-foreground"
      >
        Challenge library
      </h2>
      <div className="mb-4 grid items-end gap-inline sm:grid-cols-[minmax(0,28rem)_auto]">
        <Input
          type="search"
          label="Search challenges"
          placeholder="Search by title"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-controls={resultsId}
        />
        <label className="grid gap-2 text-xs font-semibold uppercase tracking-ui text-muted-foreground sm:justify-self-start">
          Filter by difficulty
          <select
            value={difficulty ?? ""}
            onChange={(event) => {
              const selected = event.target.value;
              setDifficulty(challengeDifficulties.find((option) => option === selected));
            }}
            aria-controls={resultsId}
            className="rounded-ui border border-input bg-card px-control-x py-control-y text-sm font-normal normal-case tracking-normal text-foreground"
          >
            <option value="">All difficulties</option>
            {challengeDifficulties.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      <CardHeader className="flex flex-row flex-wrap items-center justify-start gap-inline space-y-0 border-b border-border pb-4">
        {challengeFilters.map((tag) => (
          <Button
            key={tag}
            size="sm"
            variant={selectedTag === tag ? "outline" : "ghost"}
            aria-pressed={selectedTag === tag}
            aria-controls={resultsId}
            onClick={() => {
              if (tag !== selectedTag) setFilter(tag);
            }}
          >
            {tag}
          </Button>
        ))}
      </CardHeader>
      <CardContent id={resultsId} className="flex flex-col gap-stack">
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-4 px-4 text-xs uppercase tracking-ui text-muted-foreground sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_6rem]">
          <SortButton
            label="Title"
            order={sort?.by === "title" ? sort.order : undefined}
            onClick={() => toggleSort("title")}
          />
          <SortButton
            label="Difficulty"
            order={sort?.by === "difficulty" ? sort.order : undefined}
            onClick={() => toggleSort("difficulty")}
          />
          <SortButton
            label="Solve rate"
            order={sort?.by === "solveRate" ? sort.order : undefined}
            onClick={() => toggleSort("solveRate")}
          />
          <SortButton
            label="Status"
            order={sort?.by === "status" ? sort.order : undefined}
            onClick={() => toggleSort("status")}
          />
        </div>
        <ChallengeResults
          selectedTag={selectedTag}
          difficulty={difficulty}
          search={search}
          sort={sort}
          searchPending={searchPending}
          onClearFilter={() => {
            setFilter("All");
            setDifficulty(undefined);
          }}
        />
      </CardContent>
    </Card>
  );
}

function SortButton({
  label,
  order,
  onClick,
}: {
  label: string;
  order?: ProblemSort["order"];
  onClick: () => void;
}) {
  const Icon = order === "asc" ? ArrowUp : order === "desc" ? ArrowDown : ArrowDownUp;

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 justify-self-start rounded-ui uppercase hover:text-accent aria-pressed:text-accent"
      aria-pressed={order !== undefined}
    >
      {label}
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      {order && <span className="sr-only">{order === "asc" ? "Ascending" : "Descending"}</span>}
    </button>
  );
}

function ChallengeResults({
  selectedTag,
  difficulty,
  search,
  sort,
  searchPending,
  onClearFilter,
}: {
  selectedTag: ChallengeFilter;
  difficulty?: ChallengeDifficulty;
  search: string;
  sort: ProblemSort | null;
  searchPending: boolean;
  onClearFilter: () => void;
}) {
  const firstRequest = useMemo(
    () => ({ selectedTag, difficulty, search, sort, page: 1, limit: 5 }),
    [selectedTag, difficulty, search, sort],
  );
  const [nextRequest, setNextRequest] = useState<{
    query: typeof firstRequest;
    request: typeof firstRequest;
  } | null>(null);
  const request = nextRequest?.query === firstRequest ? nextRequest.request : firstRequest;
  const [settled, setSettled] = useState<{
    request: typeof firstRequest;
    error: boolean;
  } | null>(null);
  const [displayed, setDisplayed] = useState<{
    query: typeof firstRequest;
    results: ProblemPage;
  } | null>(null);
  const [retry, setRetry] = useState(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const results = displayed?.results;
  const displayedTag = displayed?.query.selectedTag ?? selectedTag;
  const displayedDifficulty = displayed?.query.difficulty;
  const displayedSearch = displayed?.query.search ?? search;
  const status = settled?.request !== request
    ? "loading"
    : settled.error ? "error" : "ready";
  const updating = searchPending || (status === "loading" && request.page === 1);
  const hasMore = displayed?.query === firstRequest &&
    results !== undefined && results.page * results.limit < results.total;

  useEffect(() => {
    const controller = new AbortController();
    const tag = request.selectedTag === "All" ? undefined : request.selectedTag;

    void listProblems({
      page: request.page,
      limit: request.limit,
      tag,
      difficulty: request.difficulty,
      search: request.search,
      sort: request.sort,
    }, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;

        setDisplayed((current) => ({
          query: firstRequest,
          results: {
            ...response,
            items: request.page > 1 && current?.query === firstRequest
              ? [...current.results.items, ...response.items]
              : response.items,
          },
        }));
        setSettled({ request, error: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSettled({ request, error: true });
      });

    return () => controller.abort();
  }, [firstRequest, request, retry]);

  useEffect(() => {
    const marker = loadMoreRef.current;
    if (!marker || !results || !hasMore || status !== "ready" || searchPending) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;

        observer.disconnect();
        setNextRequest({
          query: firstRequest,
          request: { ...firstRequest, page: results.page + 1, limit: results.limit },
        });
      },
      { rootMargin: "10px" },
    );

    observer.observe(marker);
    return () => observer.disconnect();
  }, [results, hasMore, status, searchPending, firstRequest]);

  return (
    <>
      {results && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs text-muted-foreground tabular-nums"
        >
          {updating ? "Updating challenges…" : (
            <>
              Showing {results.items.length} of {results.total}{displayedDifficulty && ` ${displayedDifficulty.toLowerCase()}`} challenges
              {displayedTag !== "All" && ` in ${displayedTag}`}
            </>
          )}
        </p>
      )}
      {results &&
        (results.items.length > 0 ? (
          <ul
            aria-label="Challenges"
            aria-busy={searchPending || status === "loading"}
            className="flex flex-col gap-stack"
          >
            {results.items.map((challenge) => (
              <ChallengeRow key={challenge.id} challenge={challenge} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-stack rounded-ui border border-border bg-card/20 px-gutter py-8 text-center">
            <p className="text-sm text-muted-foreground">
              {displayedSearch
                ? "No challenges match your search."
                : displayedTag === "All"
                ? "No challenges found."
                : `No challenges found for ${displayedTag}.`}
            </p>
            {!updating && (selectedTag !== "All" || difficulty) && (
              <Button variant="outline" onClick={onClearFilter}>
                Clear filters
              </Button>
            )}
          </div>
        ))}
      {status === "loading" && (!results || request.page > 1) && (
        <div className="flex items-center justify-center gap-inline py-6 text-accent">
          <Spinner size="sm" label={results ? "Loading more challenges" : "Loading challenges"} />
          <span aria-hidden="true" className="text-xs uppercase tracking-ui">
            {results ? "Loading more challenges…" : "Loading challenges…"}
          </span>
        </div>
      )}
      {status === "error" && (
        <div role="alert" className="flex flex-col items-start gap-stack">
          <p>Unable to load challenges.</p>
          <Button
            variant="outline"
            onClick={() => {
              setSettled(null);
              setRetry((previous) => previous + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {hasMore && <div ref={loadMoreRef} aria-hidden="true" className="h-px" />}
    </>
  );
}

import Pagination from "./Pagination";
import PageSizeSelector from "./PageSizeSelector";

interface ListPaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  pageSizes: number[];
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export default function ListPagination({
  page, limit, total, totalPages, pageSizes, onPageChange, onLimitChange,
}: ListPaginationProps) {
  return (
    <>
      <nav
        aria-label="List pagination"
        className="w-full rounded-2xl border border-border bg-surface px-4 py-3 sm:px-5 sm:py-3"
      >
        <Pagination
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={onPageChange}
          trailingControl={<PageSizeSelector value={limit} options={pageSizes} onChange={onLimitChange} />}
        />
      </nav>
    </>
  );
}

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSearch } from '@/hooks/useSearch';
import { SearchResultItem, SearchResultItemProps } from './search-result-item';
import { LoadMoreButton } from '@/components/shared/load-more';
import { EmptyList } from '@/components/shared/empty-list';

export function SearchResultsList(props: Readonly<SearchResultItemProps>) {
  const { t } = useTranslation('songs');

  const { results, hasMore, loadMore, isSearching } = useSearch();

  const handleLoadMore = () => {
    loadMore().catch((e) => {
      toast.error(t('error.search'), {
        description: e?.message || '',
      });
    });
  };

  return (
    <>
      {results.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {results.map((item) => (
            <SearchResultItem key={item.id} item={item} {...props} />
          ))}
        </ul>
      )}
      {hasMore && <LoadMoreButton onClick={handleLoadMore} isLoading={isSearching} />}
      {!isSearching && results.length === 0 && <EmptyList className="mt-2" />}
    </>
  );
}

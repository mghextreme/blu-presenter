import { ReactNode } from 'react';
import {
  Card,
  CardDescription,
  CardHeader,
  CardHeaderActions,
  CardHeaderText,
  CardTitle,
} from '@/components/ui/card';
import { OrgBadge } from '@/components/shared/org-badge';
import { ListItemBadgesAndActions } from '@/components/shared/list-item-badges-and-actions';
import {
  listItemActionsClassName,
  listItemHeaderClassName,
  listItemTextClassName,
} from '@/lib/list-item-layout';

interface ListItemCardProps {
  title: string;
  description?: string;
  organization?: { id?: number; name?: string } | null;
  additionalBadges?: ReactNode;
  actions?: ReactNode;
}

export function ListItemCard({
  title,
  description,
  organization,
  additionalBadges,
  actions,
}: Readonly<ListItemCardProps>) {
  return (
    <Card>
      <CardHeader className={listItemHeaderClassName}>
        <CardHeaderText className={listItemTextClassName}>
          <CardTitle className="wrap-anywhere">{title}</CardTitle>
          {description && (
            <CardDescription className="wrap-anywhere">{description}</CardDescription>
          )}
        </CardHeaderText>
        <CardHeaderActions className={listItemActionsClassName}>
          <ListItemBadgesAndActions
            className="w-full"
            badges={
              (organization !== undefined || additionalBadges) && (
                <>
                  <OrgBadge organization={organization} />
                  {additionalBadges}
                </>
              )
            }
            actions={actions}
          />
        </CardHeaderActions>
      </CardHeader>
    </Card>
  );
}

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ReactNode, useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { CaretSortIcon } from '@radix-ui/react-icons';
import DocumentDuplicateIcon from '@heroicons/react/24/solid/DocumentDuplicateIcon';
import CheckIcon from '@heroicons/react/24/solid/CheckIcon';
import { toast } from 'sonner';
import { describeApiError, IOrganization } from '@/types';

type Transfer = (targetOrgId: number, sourceOrgId: number) => Promise<void>;

interface SendToOrganizationDialogProps {
  itemName: ReactNode;
  sourceOrgId?: number;
  targetOrganizations: IOrganization[];
  canMove: boolean;
  onCopy: Transfer;
  onMove: Transfer;
}

export function SendToOrganizationDialog({
  itemName,
  sourceOrgId,
  targetOrganizations,
  canMove,
  onCopy,
  onMove,
}: Readonly<SendToOrganizationDialogProps>) {
  const { t } = useTranslation('app');
  const organizationListId = useId();
  const moveSwitchId = useId();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [move, setMove] = useState(false);

  const organizations = targetOrganizations
    .filter((org) => !move || org.id !== sourceOrgId)
    .map((org) => ({ ...org, name: org.name || t('sendToOrganization.defaultName') }));
  const onlyOrganization = organizations.length === 1 ? organizations[0].id : undefined;

  const [pickedOrg, setPickedOrg] = useState<number | undefined>();
  const selectedOrg = organizations.some((org) => org.id === pickedOrg)
    ? pickedOrg
    : onlyOrganization;

  const transfer = useMutation({
    mutationFn: ({
      targetOrgId,
      sourceOrgId,
      move,
    }: {
      targetOrgId: number;
      sourceOrgId: number;
      move: boolean;
    }) => (move ? onMove : onCopy)(targetOrgId, sourceOrgId),
    onSuccess: (_, { move }) =>
      toast.success(t(move ? 'sendToOrganization.moveSuccess' : 'sendToOrganization.copySuccess')),
    onError: async (e, { move }) => {
      toast.error(t(move ? 'sendToOrganization.moveError' : 'sendToOrganization.copyError'), {
        description: await describeApiError(e),
      });
    },
  });

  const onSubmit = () => {
    if (!selectedOrg || !sourceOrgId) {
      return;
    }
    transfer.mutate({ targetOrgId: selectedOrg, sourceOrgId, move: canMove && move });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size="sm"
          className="flex-0"
          disabled={!sourceOrgId}
          title={t('sendToOrganization.action')}
        >
          <DocumentDuplicateIcon className="size-3" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('sendToOrganization.title')}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              <h4 className="text-lg mt-2 mb-4">{itemName}</h4>
              <div className="mb-2">{t('sendToOrganization.description')}</div>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={pickerOpen}
                    aria-controls={organizationListId}
                    className="w-full justify-between"
                  >
                    {selectedOrg
                      ? organizations.find((org) => org.id === selectedOrg)?.name
                      : t('sendToOrganization.selectOrg')}
                    <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandInput
                      placeholder={t('sendToOrganization.searchOrgs')}
                      className="h-9"
                    />
                    <CommandList id={organizationListId}>
                      <CommandEmpty>{t('sendToOrganization.noOrgFound')}</CommandEmpty>
                      <CommandGroup>
                        {organizations.map((org) => (
                          <CommandItem
                            key={org.id}
                            value={org.id.toString()}
                            onSelect={(currentValue: string) => {
                              const orgId = Number(currentValue);
                              setPickedOrg(orgId === selectedOrg ? undefined : orgId);
                              setPickerOpen(false);
                            }}
                          >
                            {org.name}
                            <CheckIcon
                              className={cn(
                                'ml-auto',
                                selectedOrg === org.id ? 'opacity-100' : 'opacity-0',
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {canMove && (
                <div className="mt-4 flex items-start gap-3">
                  <Switch id={moveSwitchId} checked={move} onCheckedChange={setMove} />
                  <div className="grid gap-1">
                    <Label htmlFor={moveSwitchId}>{t('sendToOrganization.moveLabel')}</Label>
                    <span className="text-xs">{t('sendToOrganization.moveHint')}</span>
                  </div>
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('sendToOrganization.cancel')}</AlertDialogCancel>
          <AlertDialogAction disabled={!selectedOrg || transfer.isPending} onClick={onSubmit}>
            {t('sendToOrganization.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

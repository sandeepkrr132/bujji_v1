import { useEffect, useRef } from 'react';
import { ChevronRight, PhoneCall, PhoneOff, X } from 'lucide-react';
import type {
  CallFlowState,
  Contact,
  MessagePromptState,
  PhoneNumberOption,
} from '../types/bujji';
import { sanitizeTelHref } from '../utils/contactMatcher';
import { ConfirmationDialog } from './ConfirmationDialog';

interface BigConfirmationOverlayProps {
  callState: CallFlowState;
  messagePrompt: MessagePromptState;
  onConfirmCallViaOverlay: () => void;
  onSelectContact: (contact: Contact) => void;
  onSelectPhone: (contact: Contact, phone: PhoneNumberOption) => void;
  onConfirmNextMessage: () => void;
  onCancelNextMessage: () => void;
  onCancel: () => void;
}

export function BigConfirmationOverlay({
  callState,
  messagePrompt,
  onConfirmCallViaOverlay,
  onSelectContact,
  onSelectPhone,
  onConfirmNextMessage,
  onCancelNextMessage,
  onCancel,
}: BigConfirmationOverlayProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const isOpen =
    messagePrompt.requiresBigButtonFallback || Boolean(callState.requiresBigButtonFallback);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  if (messagePrompt.requiresBigButtonFallback) {
    return (
      <ConfirmationDialog
        ref={dialogRef}
        title="తర్వాతది చదవనా?"
        subtitle="Read the next message?"
        buttons={[
          {
            label: 'అవును',
            onClick: onConfirmNextMessage,
            icon: <ChevronRight />,
            variant: 'primary',
            ariaLabel: 'అవును, తర్వాత మెసేజ్ చదవండి (Yes, read next message)',
          },
          {
            label: 'వద్దు',
            onClick: onCancelNextMessage,
            icon: <X />,
            variant: 'danger',
            ariaLabel: 'వద్దు, చదవడం ఆపండి (No, stop reading)',
          },
        ]}
      />
    );
  }

  if (!callState.requiresBigButtonFallback) return null;

  if (
    (callState.status === 'confirm_single' || callState.status === 'ready_to_dial') &&
    callState.selectedContact &&
    callState.selectedPhone
  ) {
    const contact = callState.selectedContact;
    const phone = callState.selectedPhone;

    return (
      <ConfirmationDialog
        ref={dialogRef}
        title={contact.relationshipTe
          ? `${contact.relationshipTe}, ${contact.teluguName} గారికి ఫోన్ చేయాలా?`
          : `${contact.teluguName} గారికి ఫోన్ చేయాలా?`}
        subtitle={`${contact.name} · ${phone.number}`}
        buttons={[
          {
            label: 'అవును',
            href: sanitizeTelHref(phone.number),
            onClick: onConfirmCallViaOverlay,
            icon: <PhoneCall />,
            variant: 'primary',
            ariaLabel: `అవును, ${contact.teluguName} గారికి ఫోన్ చేయండి (Yes, call ${contact.name} at ${phone.number})`,
          },
          {
            label: 'వద్దు',
            onClick: onCancel,
            icon: <X />,
            variant: 'danger',
            ariaLabel: 'వద్దు, ఫోన్ చేయొద్దు (No, cancel call)',
          },
        ]}
      />
    );
  }

  if (
    callState.status === 'disambiguate_contact' &&
    callState.duplicateMatches &&
    callState.duplicateMatches.length >= 2
  ) {
    const first = callState.duplicateMatches[0];
    const second = callState.duplicateMatches[1];

    return (
      <ConfirmationDialog
        ref={dialogRef}
        title="మొదటిది లేదా రెండోది? ఎవరికి ఫోన్ చేయాలి?"
        subtitle="First or second? Who to call?"
        buttons={[
          {
            label: `1. మొదటిది · ${first.teluguName}`,
            onClick: () => onSelectContact(first),
            icon: <PhoneCall />,
            variant: 'secondary',
            size: 'medium',
            ariaLabel: `1. మొదటిది, ${first.teluguName} (${first.name}) ఎంచుకోండి`,
          },
          {
            label: `2. రెండోది · ${second.teluguName}`,
            onClick: () => onSelectContact(second),
            icon: <PhoneCall />,
            variant: 'secondary',
            size: 'medium',
            ariaLabel: `2. రెండోది, ${second.teluguName} (${second.name}) ఎంచుకోండి`,
          },
          {
            label: 'వద్దు · Cancel',
            onClick: onCancel,
            icon: <PhoneOff />,
            variant: 'danger',
            size: 'medium',
            ariaLabel: 'వద్దు, ఫోన్ రద్దు చేయండి (Cancel call)',
          },
        ]}
      />
    );
  }

  if (
    callState.status === 'choose_number' &&
    callState.selectedContact &&
    callState.selectedContact.phones.length >= 2
  ) {
    const contact = callState.selectedContact;
    const firstPhone = contact.phones[0];
    const secondPhone = contact.phones[1];

    return (
      <ConfirmationDialog
        ref={dialogRef}
        title={`${contact.teluguName} గారి ఏ నంబర్? మొదటిది లేదా రెండోది?`}
        subtitle={`${contact.name} · Which number?`}
        buttons={[
          {
            label: `1. మొదటిది · ${firstPhone.labelTe}`,
            onClick: () => onSelectPhone(contact, firstPhone),
            icon: <PhoneCall />,
            variant: 'secondary',
            size: 'medium',
            ariaLabel: `1. మొదటిది, ${firstPhone.labelTe} (${firstPhone.labelEn}), ${firstPhone.number}`,
          },
          {
            label: `2. రెండోది · ${secondPhone.labelTe}`,
            onClick: () => onSelectPhone(contact, secondPhone),
            icon: <PhoneCall />,
            variant: 'secondary',
            size: 'medium',
            ariaLabel: `2. రెండోది, ${secondPhone.labelTe} (${secondPhone.labelEn}), ${secondPhone.number}`,
          },
          {
            label: 'వద్దు · Cancel',
            onClick: onCancel,
            icon: <PhoneOff />,
            variant: 'danger',
            size: 'medium',
            ariaLabel: 'వద్దు, phone selection రద్దు చేయండి (Cancel phone selection)',
          },
        ]}
      />
    );
  }

  return null;
}
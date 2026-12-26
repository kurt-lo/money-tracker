import { Text } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { Page } from '@/components/page';

export default function Paydays() {
  return (
    <Page tab title="Paydays">
      <GlassCard>
        <Text className="font-body text-base text-ink">Each payday and what it paid for will appear here.</Text>
      </GlassCard>
    </Page>
  );
}

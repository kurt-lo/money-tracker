import { Text } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { Page } from '@/components/page';

export default function History() {
  return (
    <Page tab title="History">
      <GlassCard>
        <Text className="font-body text-base text-ink">Your entries will appear here.</Text>
      </GlassCard>
    </Page>
  );
}

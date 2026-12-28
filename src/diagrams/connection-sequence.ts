export const connectionSequence = {
  id: 'connection-sequence',
  title: 'The sequence of a connection',
  caption: 'An arrow with dashes is a reply.',
  description:
    'The machine that connects, the platform, the relay and the host send these messages in the sequence of the list that follows.',
  participants: [
    { id: 'machine', label: 'Machine that connects' },
    { id: 'platform', label: 'Platform' },
    { id: 'relay', label: 'Relay', onlyWhereUsed: true },
    { id: 'host', label: 'Host' },
  ],
  steps: [
    { step: 1, from: ['machine', 'host'], to: 'platform', label: 'sign in' },
    { step: 2, from: 'platform', to: ['machine', 'host'], label: 'temporary relay password', reply: true },
    { step: 3, from: ['machine', 'host'], to: 'platform', label: 'connection for requests and replies' },
    { step: 4, from: 'machine', to: 'platform', label: 'request with its addresses to the "host identity"' },
    { step: 5, from: 'platform', to: 'host', label: 'request' },
    { step: 5, from: 'host', to: 'platform', label: 'reply with its addresses', reply: true },
    { step: 5, from: 'platform', to: 'machine', label: 'reply', reply: true },
    { step: 6, from: 'machine', to: 'host', label: 'try pairs of addresses', both: true },
    {
      when: 'only if no other path is available',
      steps: [
        { from: 'relay', to: ['machine', 'host'], label: 'data of the session', both: true },
      ],
    },
    { step: 7, from: 'machine', to: 'host', label: 'protocol version' },
    { step: 8, from: 'host', to: 'machine', label: 'ID and version of each mod' },
    { step: 8, from: 'host', to: 'machine', label: 'map' },
    {
      step: 9,
      when: 'if a mod is missing or has a different version',
      steps: [{ note: 'disconnects', over: 'machine' }],
    },
  ],
}

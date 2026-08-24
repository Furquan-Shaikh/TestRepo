import {
  animate,
  group,
  query,
  style,
  transition,
  trigger,
} from '@angular/animations';

export const routeFadeAnimation = trigger('routeFade', [
  transition('* <=> *', [
    query(
      ':enter, :leave',
      [
        style({
          position: 'absolute',
          inset: 0,
          width: '100%',
        }),
      ],
      { optional: true }
    ),
    group([
      query(
        ':leave',
        [animate('180ms ease', style({ opacity: 0, transform: 'translateY(6px)' }))],
        { optional: true }
      ),
      query(
        ':enter',
        [
          style({ opacity: 0, transform: 'translateY(6px)' }),
          animate('240ms ease', style({ opacity: 1, transform: 'translateY(0)' })),
        ],
        { optional: true }
      ),
    ]),
  ]),
]);

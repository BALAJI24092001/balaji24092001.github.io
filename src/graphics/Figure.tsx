import {VStack} from '@astryxdesign/core/VStack';
import type {Figure as Drawing, HairlineOptions} from '@lucasmarkes/hairline';
import {useEffect, useRef, type Ref} from 'react';

interface Props extends Pick<HairlineOptions, 'intensity' | 'onRead'> {
  draw: (el: HTMLElement, options?: HairlineOptions) => Drawing; label: string; ref?: Ref<HTMLElement>;
}

// One Hairline figure. The package's own React entry would bring all 33 of them into the bundle.
export function Figure({draw, label, intensity, onRead, ref}: Props) {
  const frame = useRef<HTMLElement>(null), read = useRef(onRead);
  useEffect(() => { read.current = onRead; });
  useEffect(() => {
    const figure = draw(frame.current!.firstElementChild as HTMLElement, {label, intensity, onRead: (text) => read.current?.(text)});
    return figure.destroy;
  }, [draw, label, intensity]);
  return <VStack ref={frame} className="figure"><VStack ref={ref} data-hairline="" /></VStack>;
}

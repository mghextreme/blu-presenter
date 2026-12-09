import {
  ISlideContent,
  ISlideImageContent,
  ISlideMediaContent,
  ISlideTextContent,
  ISlideTitleContent,
  ITheme,
  LyricsTheme,
} from '@/types';
import { useController } from '@/hooks/useController';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useWindow } from '@/hooks/useWindow';
import { cn } from '@/lib/utils';
import { buildFontStyle } from '@/lib/style';
import { mediaThemeConfig } from '@/lib/theme-config';
import { LocalMediaContent } from './local-media-content';

type SingleSlideVisualizerProps = {
  theme?: ITheme;
};

export const SingleSlideVisualizer = forwardRef(
  ({ theme = LyricsTheme }: Readonly<SingleSlideVisualizerProps>, ref) => {
    if (theme.extends === 'teleprompter') {
      return <></>; // Teleprompter theme is not supported in single slide visualizer
    }

    return <SingleSlideVisualizerContent theme={theme} ref={ref} />;
  },
);

const SingleSlideVisualizerContent = forwardRef(
  ({ theme }: Readonly<Required<SingleSlideVisualizerProps>>, ref) => {
    const { selectedSlide, overrideSlide, selection } = useController((s) => ({
      selectedSlide: s.selectedSlide,
      overrideSlide: s.overrideSlide,
      selection: s.selection,
    }));

    const { childWindow } = useWindow();

    const wrapperDiv = useRef<HTMLDivElement>(null);
    const [fontSize, setFontSize] = useState<string>('8vh');
    const updateFontSize = () => {
      const w = wrapperDiv?.current?.clientWidth ?? 1280;
      const h = wrapperDiv?.current?.clientHeight ?? 720;

      const relW = w / 16;
      const relH = h / 9;
      const minRel = Math.min(relW, relH);

      setFontSize((minRel / 1.5).toFixed(2) + 'px');
    };

    useEffect(() => {
      updateFontSize();

      const targetWindow = childWindow ?? window;
      targetWindow.addEventListener('resize', updateFontSize);

      return () => {
        targetWindow.removeEventListener('resize', updateFontSize);
      };
    }, [childWindow]);

    const getContentToShow = (): ISlideContent[] => {
      if (overrideSlide !== undefined) {
        return overrideSlide.content ?? [];
      }

      const content = selectedSlide?.content ?? [];

      if (theme.extends === 'subtitles') {
        return content.length > 0 ? [content[selection.part ?? 0]] : [];
      }
      return content;
    };
    const toShow = getContentToShow();

    const getTitleContent = (content: ISlideTitleContent) => {
      return (
        <div className={theme.extends == 'lyrics' ? 'py-[1em]' : ''}>
          <h1
            className={theme.config?.title?.fontFamily}
            style={buildFontStyle(theme.config?.title, {
              fontSize: 125,
              fontWeight: 700,
            })}
          >
            {content.title.replace(/\s+/g, ' ')}
          </h1>
          {content?.subtitle && (
            <h2
              className={cn('mt-[.25em]', theme.config?.artist?.fontFamily)}
              style={buildFontStyle(theme.config?.artist, {
                fontSize: 75,
                fontWeight: 500,
              })}
            >
              {content.subtitle.replace(/\s+/g, ' ')}
            </h2>
          )}
        </div>
      );
    };

    const getTextContent = (content: ISlideTextContent) => {
      return (
        <div
          className={cn('whitespace-pre-wrap', theme.config?.lyrics?.fontFamily)}
          style={buildFontStyle(theme.config?.lyrics, {
            fontSize: 100,
            fontWeight: 400,
          })}
        >
          {content.text.replace(/_/g, '').replace(/[^\S\r\n]+/g, ' ')}
        </div>
      );
    };

    const getImageContent = (content: ISlideImageContent) => {
      if (theme.extends === 'subtitles') {
        return <></>;
      }

      return (
        <div className="flex justify-center">
          <img src={content.url} alt={content.alt} />
        </div>
      );
    };

    useImperativeHandle(ref, () => ({
      update: updateFontSize,
    }));

    const emptyBackgroundColor = theme.config?.invisibleOnEmptyItems
      ? 'transparent'
      : theme.config?.backgroundColor;

    const mediaContent = toShow.find((c) => c?.type === 'media') as ISlideMediaContent | undefined;
    if (mediaContent) {
      const media = mediaThemeConfig(theme);
      return (
        <div
          ref={wrapperDiv as React.Ref<HTMLDivElement>}
          className="w-full h-full pointer-events-none"
          style={{ backgroundColor: media.enabled ? media.backgroundColor : emptyBackgroundColor }}
        >
          {media.enabled && <LocalMediaContent content={mediaContent} />}
        </div>
      );
    }

    return (
      <div
        ref={wrapperDiv as React.Ref<HTMLDivElement>}
        className={cn(
          'w-full h-full leading-[1.15em] p-[.5em] flex flex-col items-stretch pointer-events-none',
          theme.config?.position == 'top' && 'justify-start',
          theme.config?.position == 'middle' && 'justify-center',
          theme.config?.position == 'bottom' && 'justify-end',
          theme.config?.alignment == 'left' && 'text-start',
          theme.config?.alignment == 'center' && 'text-center',
          theme.config?.alignment == 'right' && 'text-end',
        )}
        style={{
          fontSize: fontSize,
          backgroundColor:
            selectedSlide?.isEmpty === true ? emptyBackgroundColor : theme.config?.backgroundColor,
          color: theme.config?.foregroundColor,
        }}
      >
        {toShow.length > 0 &&
          toShow.map((c, ix) =>
            !!c ? (
              <div key={ix}>
                {c.type == 'title' && getTitleContent(c as ISlideTitleContent)}
                {c.type == 'lyrics' && getTextContent(c as ISlideTextContent)}
                {c.type == 'image' && getImageContent(c as ISlideImageContent)}
              </div>
            ) : (
              <></>
            ),
          )}
      </div>
    );
  },
);

export function optimizeImageUrl(source: string, width: number) {
  const targetWidth = Math.max(1, Math.round(width));

  try {
    const url = new URL(source);

    if (url.hostname.endsWith('.imgix.net')) {
      url.searchParams.set('auto', 'format,compress');
      url.searchParams.set('fit', 'max');
      url.searchParams.set('q', '82');
      url.searchParams.set('w', String(targetWidth));
    } else if (url.hostname === 'cdn.shopify.com') {
      url.searchParams.set('width', String(targetWidth));
    } else if (url.hostname === 'res.cloudinary.com') {
      const pathSegments = url.pathname.split('/');
      const uploadIndex = pathSegments.indexOf('upload');

      if (uploadIndex !== -1) {
        const nextSegment = pathSegments[uploadIndex + 1] ?? '';
        const isTransformation = /^(?:a|b|c|d|e|f|fl|g|h|l|o|q|r|t|w|x|y|z|ar|ac|br|bo|co|cs|dn|du|eo|if|ki|pg|so|sp|u)_[^/]+$/.test(nextSegment);

        if (isTransformation) {
          const transformations = nextSegment.split(',').filter((item) => !/^w_\d+$/.test(item));
          transformations.push(`w_${targetWidth}`);
          pathSegments[uploadIndex + 1] = transformations.join(',');
        } else {
          pathSegments.splice(uploadIndex + 1, 0, `f_auto,q_auto,w_${targetWidth}`);
        }

        url.pathname = pathSegments.join('/');
      }
    }

    return url.toString();
  } catch {
    return source;
  }
}

export function responsiveImage(source: string, widths: number[]) {
  return widths.map((width) => `${optimizeImageUrl(source, width)} ${width}w`).join(', ');
}

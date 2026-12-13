export interface XMLValidationResult {
  error: boolean;
  message: string | null;
}

const validateXML = (xmlText: string): XMLValidationResult => {
  const ret = (error: boolean, message: string | null = null): XMLValidationResult => ({
    error,
    message,
  });

  let xt = '';
  let h3OK = 1;

  function checkErrorXML(x: Node): void {
    xt = '';
    h3OK = 1;
    checkXML(x);
  }

  function checkXML(n: Node): void {
    const nam = n.nodeName;
    if (nam === 'h3') {
      if (h3OK === 0) {
        return;
      }
      h3OK = 0;
    }
    if (nam === '#text') {
      xt = `${xt}${n.nodeValue ?? ''}\n`;
    }
    for (let i = 0; i < n.childNodes.length; i++) {
      checkXML(n.childNodes[i]);
    }
  }

  if (typeof document.implementation.createDocument === 'function') {
    let xmlDoc: Document;
    try {
      const parser = new DOMParser();
      xmlDoc = parser.parseFromString(xmlText, 'application/xml');
    } catch (err: unknown) {
      return ret(true, err instanceof Error ? err.message : String(err));
    }

    if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
      checkErrorXML(xmlDoc.getElementsByTagName('parsererror')[0]);
      return ret(true, xt);
    }
    return ret(false);
  }

  return ret(true, 'Your browser does not support XML syntax validation.');
};

export default validateXML;

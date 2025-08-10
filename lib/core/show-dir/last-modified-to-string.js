'use strict';

module.exports = function lastModifiedToString(stat) {
  const t = new Date(stat.mtime);
  return (t.toLocaleString(navigator.language,
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }
  ));
};

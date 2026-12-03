// scripts/echarts.js
hexo.extend.tag.register('echarts', function (args, content) {
  const id = args[0] || 'echart_' + Math.floor(Math.random() * 1000000);
  const optionString = content.replace(/\n/g, '');

  return `
<div id="chart-${id}" style="width:100%;height:20rem;"></div>
<script>
(function() {
  // -------------------------------
  // 全局只加载一次 ECharts
  // -------------------------------
  function loadECharts(callback) {
    if (window._echarts_loaded) {
      callback();
      return;
    }
    const script = document.createElement('script');
    script.src = "https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js";
    script.onload = function() {
      window._echarts_loaded = true;
      callback();
    };
    document.head.appendChild(script);
  }

  loadECharts(function() {
    // -------------------------------
    // 获取 CSS 变量
    // -------------------------------
    let cssVars = {};
    function updateCSSVars() {
      const styles = getComputedStyle(document.documentElement);
      for (let i = 0; i < styles.length; i++) {
        const name = styles[i];
        if (name.startsWith('--')) cssVars[name] = styles.getPropertyValue(name).trim();
      }
    }
    updateCSSVars();

    // -------------------------------
    // 初始化图表
    // -------------------------------
    const chartEl = document.getElementById('chart-${id}');
    const chart = echarts.init(chartEl, null, { renderer: 'svg', devicePixelRatio: window.devicePixelRatio });

    // -------------------------------
    // 渲染图表
    // -------------------------------
    function renderChart() {
      let option;
      try {
        option = eval('(' + \`${optionString}\` + ')');
      } catch (e) {
        console.error('ECharts option JSON parse error:', e);
        return;
      }
      chart.setOption(option, true);
    }

    // -------------------------------
    // 监听 window.siteData 变化（防抖 0.2 秒）
    // -------------------------------
    let renderTimer = null;
    window.addEventListener('siteDataChange', function() {
      if (renderTimer) clearTimeout(renderTimer);
      renderTimer = setTimeout(() => {
        renderChart();
        renderTimer = null;
      }, 200); // 200ms 防抖
    });

    // -------------------------------
    // 监听主题变化
    // -------------------------------
    const observer = new MutationObserver(() => {
      updateCSSVars();
      renderChart();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // -------------------------------
    // 窗口 resize
    // -------------------------------
    window.addEventListener('resize', () => {
      chart.resize();
      renderChart();
    });
  });
})();
</script>
  `;
}, { ends: true });

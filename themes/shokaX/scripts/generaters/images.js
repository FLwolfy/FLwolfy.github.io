const { readdir, readFile } = require('node:fs/promises');
const path = require('path');
async function readFilesRecursive(baseDir, themeAssets, subDir = "") {
    const fullDir = path.join(baseDir, subDir);
    const entries = await readdir(fullDir, {
        withFileTypes: true
    });
    const results = [];
    for (const entry of entries){
        const entryPath = path.join(fullDir, entry.name);
        const relativePath = path.join(subDir, entry.name);
        if (entry.isDirectory()) {
            const subResults = await readFilesRecursive(baseDir, themeAssets, relativePath);
            results.push(...subResults);
        } else if (entry.isFile()) {
            const fileContent = await readFile(entryPath);
            results.push({
                path: path.join(themeAssets, relativePath).replace(/\\/g, "/"),
                data: fileContent
            });
        }
    }
    return results;
}
hexo.extend.generator.register("images", async (locals)=>{
    const theme = hexo.theme.config;
    const dir = path.join(hexo.source_dir, "_data", theme.assets);
    try {
        const result = await readFilesRecursive(dir, theme.assets);
        return result;
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }
});

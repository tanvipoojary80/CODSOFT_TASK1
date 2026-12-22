import ts from 'typescript-eslint'
export default [{files:['**/*.ts','**/*.tsx'],languageOptions:{parser:ts.parser},plugins:{'@typescript-eslint':ts.plugin},rules:{'@typescript-eslint/no-unused-vars':'error','no-debugger':'error','no-unreachable':'error','no-constant-condition':'error','no-dupe-keys':'error'}}]

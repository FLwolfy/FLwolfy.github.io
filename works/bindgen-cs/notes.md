BGCS reads native headers and generates C# sources, manifests, and diagnostics. A project can invoke it from the terminal or integrate it into another C# tool.

When an API needs a C ABI bridge, BGCS generates the native source alongside the managed output. The consuming project still owns compilation and linking.

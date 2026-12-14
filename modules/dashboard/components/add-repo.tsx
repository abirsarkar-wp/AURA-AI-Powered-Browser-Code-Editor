"use client";

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ArrowDown, Loader2 } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { createPlayground } from "../actions"
import { SaveUpdatedCode } from "@/modules/playground/actions"
import { fetchGithubRepo } from "../lib/github-import"

const AddRepo = () => {
  const [open, setOpen] = useState(false)
  const [repo, setRepo] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { title, description, template, content } = await fetchGithubRepo(repo)
      const playground = await createPlayground({ title, description, template })
      if (!playground) throw new Error("Could not create the playground.")
      if (!(await SaveUpdatedCode(playground.id, content))) throw new Error("Could not save the repository files.")
      toast.success(`Imported ${title}`)
      setOpen(false)
      router.push(`/playground/${playground.id}`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <div
      onClick={() => setOpen(true)}
      className="group px-6 py-6 flex flex-row justify-between items-center border rounded-lg bg-muted cursor-pointer
      transition-all duration-300 ease-in-out
      hover:bg-background hover:border-[#E93F3F] hover:scale-[1.02]
      shadow-[0_2px_10px_rgba(0,0,0,0.08)]
      hover:shadow-[0_10px_30px_rgba(233,63,63,0.15)]"
    >
      <div className="flex flex-row justify-center items-start gap-4">
        <Button
          variant={"outline"}
          className="flex justify-center items-center bg-white group-hover:bg-[#fff8f8] group-hover:border-[#E93F3F] group-hover:text-[#E93F3F] transition-colors duration-300"
          size={"icon"}
          aria-label="Open GitHub repository"
        >
          <ArrowDown size={30} className="transition-transform duration-300 group-hover:translate-y-1" />
        </Button>
        <div className="flex flex-col">
          <h1 className="text-xl font-bold text-[#e93f3f]">Open Github Repository</h1>
          <p className="text-sm text-muted-foreground max-w-[220px]">Work with your repositories in our editor</p>
        </div>
      </div>

      <div className="relative overflow-hidden">
        <Image
          src={"/github.svg"}
          alt="Open GitHub repository"
          width={150}
          height={150}
          className="transition-transform duration-300 group-hover:scale-110"
        />
      </div>
    </div>

    <Dialog open={open} onOpenChange={(o) => !loading && setOpen(o)}>
      <DialogContent>
        <form onSubmit={handleImport} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Open a GitHub repository</DialogTitle>
            <DialogDescription>
              Paste a public repository URL or owner/repo. Its files are copied into a new playground you can edit and run.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            aria-label="GitHub repository"
            placeholder="https://github.com/owner/repo"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            disabled={loading}
          />
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>Cancel</Button>
            <Button type="submit" variant="brand" disabled={loading || !repo.trim()}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Importing…" : "Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  )
}

export default AddRepo
